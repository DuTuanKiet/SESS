const { OAuth2Client } = require('google-auth-library');
const env = require('../config/env');
const User = require('../models/User');
const Otp = require('../models/Otp');
const tokenService = require('./tokenService');
const mailerService = require('./mailerService');
const whitelistService = require('./whitelistService');
const judgeWhitelistService = require('./judgeWhitelistService');
const { createAuditLog } = require('./auditService');
const ApiError = require('../utils/apiError');
const { USER_ROLES, USER_STATUS, AUTH_PROVIDERS, AUDIT_ACTIONS, AUDIT_ENTITIES, AUDIT_SEVERITY } = require('../utils/constants');
const { sha256, generateNumericCode, safeEqual } = require('../utils/security');
const {
  isNonEmptyString,
  assertRequired,
  assertEmail,
  isStudentEmail,
  extractStudentIdFromEmail,
  escapeRegex,
  parseLoginIdentifier,
  assertNumericCode,
} = require('../utils/validation');

let googleClient;

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

/** Chặn cấp phiên khi người dùng đăng nhập nhầm cổng. */
const assertPortalAccess = ({ user, portalType } = {}) => {
  if (!portalType) return;

  const role = String(user?.role || user?.systemRole || '').toLowerCase();
  if (portalType === 'admin' && role !== USER_ROLES.ADMIN) {
    throw ApiError.forbidden('Email hoặc mật khẩu không chính xác', 'PORTAL_ACCESS_DENIED');
  }
  // Admin users allowed on user portal too (will be redirected to admin dashboard after login)
};

/**
 * Kiểm tra nếu user có vai trò JUDGE thì email phải có trong JudgeWhitelist.
 * Nếu không có trong danh sách trắng BGK -> từ chối đăng nhập (403).
 */
const assertJudgeEligible = async (user) => {
  if (user.role === USER_ROLES.JUDGE || user.systemRole === USER_ROLES.JUDGE) {
    await judgeWhitelistService.assertJudgeInWhitelist(user.email);
  }
};

const getGoogleClient = () => {
  if (!env.google.clientId) {
    throw ApiError.serviceUnavailable(
      'Đăng nhập Google chưa được cấu hình trên server (thiếu GOOGLE_CLIENT_ID)',
      'GOOGLE_NOT_CONFIGURED',
    );
  }
  if (!googleClient) googleClient = new OAuth2Client(env.google.clientId);
  return googleClient;
};

/** Xác thực Google ID token mà frontend gửi lên */
const verifyGoogleIdToken = async (idToken) => {
  const ticket = await getGoogleClient()
    .verifyIdToken({ idToken, audience: env.google.clientId })
    .catch(() => {
      throw ApiError.unauthorized('Google ID token không hợp lệ hoặc đã hết hạn', 'INVALID_GOOGLE_TOKEN');
    });

  const payload = ticket.getPayload();
  if (!payload?.sub || !payload?.email) {
    throw ApiError.unauthorized('Không đọc được thông tin tài khoản từ Google', 'INVALID_GOOGLE_PROFILE');
  }

  // Kiểm tra nghiêm ngặt: email đã xác thực, đúng audience (client_id), đúng issuer Google.
  const GOOGLE_ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];
  if (payload.email_verified !== true) {
    throw ApiError.unauthorized('Email Google chưa được xác thực', 'GOOGLE_EMAIL_NOT_VERIFIED');
  }
  if (payload.aud !== env.google.clientId) {
    throw ApiError.unauthorized('Google ID token không thuộc ứng dụng này', 'INVALID_GOOGLE_AUDIENCE');
  }
  if (!GOOGLE_ISSUERS.includes(payload.iss)) {
    throw ApiError.unauthorized('Google ID token có issuer không hợp lệ', 'INVALID_GOOGLE_ISSUER');
  }

  return {
    googleId: payload.sub,
    email: payload.email,
    emailVerified: true,
    fullName: payload.name ?? '',
    avatarUrl: payload.picture ?? '',
  };
};

/**
 * Sinh OTP 6 số mới (ghi đè OTP cũ) và gửi về Gmail sinh viên qua mailerService.
 * Chống spam: bắt buộc chờ OTP_RESEND_COOLDOWN_SECONDS (mặc định 60s) mới được gửi lại.
 */
const issueOtp = async (email, user = null) => {
  // CHỐT AN TOÀN CUỐI: chỉ gửi OTP cho email sinh viên CÓ trong danh sách nhà trường.
  // Đảm bảo không nhánh code nào có thể gửi mail cho email không tồn tại trong whitelist.
  if (isStudentEmail(email)) {
    await whitelistService.assertStudentInWhitelist(email);
  }

  const existingOtp = await Otp.findOne({ email });
  const cooldownMs = env.otp.resendCooldownSeconds * 1000;
  const lastSentAt = existingOtp ? (existingOtp.sentAt ?? existingOtp.updatedAt) : null;

  if (lastSentAt && Date.now() - lastSentAt.getTime() < cooldownMs) {
    const retryAfterSeconds = Math.ceil((cooldownMs - (Date.now() - lastSentAt.getTime())) / 1000);
    throw new ApiError(
      429,
      `Bạn vừa yêu cầu mã xác minh. Vui lòng chờ ${retryAfterSeconds} giây nữa rồi thử lại.`,
      'OTP_RESEND_TOO_SOON',
      { retryAfterSeconds },
    );
  }

  const code = generateNumericCode(env.otp.length);
  const expiresAt = new Date(Date.now() + env.otp.expiresInMinutes * 60_000);
  const sentAt = new Date();

  await Otp.findOneAndUpdate(
    { email },
    { $set: { codeHash: sha256(code), attempts: 0, expiresAt, sentAt } },
    { upsert: true, setDefaultsOnInsert: true },
  );
  await mailerService.sendOtpEmail(email, code, env.otp.expiresInMinutes, user?._id);

  return { code, expiresAt };
};

/**
 * Gửi email thông báo bảo mật khi sinh viên đăng nhập thành công.
 * Đây là email phụ nên nếu gửi lỗi chỉ ghi log, KHÔNG làm hỏng kết quả xác thực của người dùng.
 */
const sendLoginNotification = async (user) => {
  // Audit log: ghi lại sự kiện xác thực thành công kèm thông tin sinh viên
  console.log(
    `[Auth] Xác thực thành công: ${user.email} | ${user.fullName || 'Chưa cập nhật'} - ${user.studentId || 'Chưa cập nhật'} | Lớp ${user.className || 'Chưa cập nhật'}`,
  );

  try {
    await mailerService.sendLoginNotificationEmail(user.email, {
      fullName: user.fullName,
      studentId: user.studentId,
      className: user.className,
    }, user._id);
  } catch (error) {
    console.error(`[Auth] Không gửi được email thông báo đăng nhập tới ${user.email}: ${error.message}`);
  }
};

/** Xác thực OTP -> kích hoạt tài khoản và trả luôn cặp token để đăng nhập */
const verifyOtp = async ({ email, otp, portalType, sessionMeta } = {}) => {
  const normalizedEmail = assertEmail(email);

  // Sinh viên: BẮT BUỘC có trong danh sách sinh viên của trường
  if (isStudentEmail(normalizedEmail)) {
    await whitelistService.assertStudentInWhitelist(normalizedEmail);
  }

  const code = assertNumericCode(otp, env.otp.length);

  const record = await Otp.findOne({ email: normalizedEmail });
  if (!record) {
    throw ApiError.badRequest('Không tìm thấy mã xác thực cho email này, vui lòng đăng ký lại', 'OTP_NOT_FOUND');
  }
  if (record.isExpired) {
    await Otp.deleteOne({ _id: record._id, codeHash: record.codeHash, expiresAt: record.expiresAt });
    throw ApiError.badRequest(
      `Mã xác thực đã hết hạn (${env.otp.expiresInMinutes} phút), vui lòng lấy mã mới`,
      'OTP_EXPIRED',
    );
  }
  if (record.attempts >= env.otp.maxAttempts) {
    throw ApiError.tooManyRequests(
      `Bạn đã nhập sai mã xác minh ${env.otp.maxAttempts} lần nên mã đã bị huỷ. Vui lòng đăng nhập lại để nhận mã mới.`,
      'OTP_MAX_ATTEMPTS',
    );
  }

  // Tăng số lần thử trước khi kiểm tra để tránh brute-force
  const activeCode = {
    _id: record._id,
    codeHash: record.codeHash,
    expiresAt: { $eq: record.expiresAt, $gt: new Date() },
  };
  const attempt = await Otp.findOneAndUpdate(
    { ...activeCode, attempts: { $lt: env.otp.maxAttempts } },
    { $inc: { attempts: 1 } },
    { returnDocument: 'after' },
  );
  if (!attempt) throw ApiError.badRequest('Mã xác thực không còn hiệu lực.', 'OTP_NOT_AVAILABLE');

  if (!safeEqual(sha256(code), record.codeHash)) {
    throw ApiError.badRequest(
      `Mã xác thực không chính xác (còn ${env.otp.maxAttempts - attempt.attempts} lần thử)`,
      'OTP_INVALID',
    );
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) throw ApiError.notFound('Không tìm thấy tài khoản với email này', 'USER_NOT_FOUND');
  if (user.status !== USER_STATUS.ACTIVE) {
    if (user.status === USER_STATUS.SUSPENDED) {
      throw ApiError.forbidden(
        'Tài khoản của bạn đã bị tạm khoá, vui lòng liên hệ quản trị viên',
        'ACCOUNT_SUSPENDED',
      );
    }
    throw ApiError.forbidden(
      'Tài khoản của bạn đã bị vô hiệu hoá, vui lòng liên hệ quản trị viên',
      'ACCOUNT_INACTIVE',
    );
  }
  assertPortalAccess({ user, portalType });
  await assertJudgeEligible(user);

  const consumed = await Otp.deleteOne(activeCode);
  if (!consumed.deletedCount) throw ApiError.badRequest('Mã xác thực không còn hiệu lực.', 'OTP_NOT_AVAILABLE');
  user.isEmailVerified = true;
  user.lastLoginAt = new Date();
  await user.save();

  // Email thông báo "xác thực & đăng nhập thành công" (kèm thông tin phiên đăng nhập)
  await sendLoginNotification(user);

  assertPortalAccess({ user, portalType });
  const tokens = await tokenService.issueTokens(user, sessionMeta);

  // Audit log: đăng nhập thành công
  createAuditLog({
    actor: user,
    action: AUDIT_ACTIONS.AUTH_LOGIN_SUCCESS,
    targetEntity: AUDIT_ENTITIES.USERS,
    targetId: user._id,
    newValues: { loginMethod: 'OTP', portalType },
    severity: AUDIT_SEVERITY.INFO,
    req: sessionMeta,
  }).catch(() => {});

  return { user, tokens };
};

/** Đăng nhập bằng email/mật khẩu */
const login = async ({ email, identifier, emailOrStudentCode, password, portalType, sessionMeta } = {}) => {
  const rawId = String(email ?? identifier ?? emailOrStudentCode ?? '').trim().toLowerCase();
  assertRequired(rawId, 'email');
  assertRequired(password, 'password');

  // Định danh có thể là Email đầy đủ hoặc Mã số sinh viên (MSSV).
  const parsed = parseLoginIdentifier(rawId);

  // Sinh viên: BẮT BUỘC có trong danh sách sinh viên của trường mới được đăng nhập/kích hoạt
  let normalizedStudentEmail = null;
  if (parsed?.type === 'email' && isStudentEmail(parsed.value)) {
    normalizedStudentEmail = parsed.value;
    await whitelistService.assertStudentInWhitelist(normalizedStudentEmail);
  }

  // Tra cứu User khớp theo: email, studentId (MSSV), hoặc suy ra email từ MSSV.
  const orConditions = [];
  if (parsed?.type === 'email') {
    orConditions.push({ email: parsed.value });
    // Nếu nhập email không phải domain sinh viên, vẫn thử khớp studentId phần local-part
    const localStudentId = extractStudentIdFromEmail(parsed.value);
    if (localStudentId) orConditions.push({ studentId: new RegExp(`^${escapeRegex(localStudentId)}$`, 'i') });
  } else if (parsed?.type === 'studentCode') {
    // MSSV thuần: khớp studentId HOẶC email dạng <mssv>@student.ctuet.edu.vn
    orConditions.push({ studentId: new RegExp(`^${escapeRegex(parsed.value)}$`, 'i') });
    orConditions.push({ email: `${parsed.value.toLowerCase()}@student.ctuet.edu.vn` });
  }

  const user = orConditions.length
    ? await User.findOne({ $or: orConditions }).select('+password')
    : null;
  if (!user) {
    // Audit log: đăng nhập thất bại - user not found
    createAuditLog({
      action: AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
      targetEntity: AUDIT_ENTITIES.USERS,
      targetId: null,
      newValues: { email: rawId, reason: 'USER_NOT_FOUND' },
      severity: AUDIT_SEVERITY.WARNING,
      req: sessionMeta,
    }).catch(() => {});
    throw ApiError.unauthorized('Email hoặc mật khẩu không chính xác', 'INVALID_CREDENTIALS');
  }

  // Cho phép đăng nhập thủ công bằng mật khẩu kể cả khi tài khoản đã liên kết Google,
  // miễn là có password (đã hash). Chỉ chặn khi là tài khoản Google thuần chưa đặt mật khẩu.
  const hasLocalPassword = !!user.password;
  if (user.authProvider === AUTH_PROVIDERS.GOOGLE && !hasLocalPassword) {
    throw ApiError.badRequest(
      'Tài khoản này đang liên kết Google và chưa đặt mật khẩu thủ công. Vui lòng đăng nhập bằng Google hoặc đặt mật khẩu.',
      'GOOGLE_ACCOUNT_NO_PASSWORD',
    );
  }
  if (!(await user.comparePassword(password))) {
    // Audit log: đăng nhập thất bại - invalid password
    createAuditLog({
      actor: user,
      action: AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
      targetEntity: AUDIT_ENTITIES.USERS,
      targetId: user._id,
      newValues: { email: user.email, reason: 'INVALID_PASSWORD' },
      severity: AUDIT_SEVERITY.WARNING,
      req: sessionMeta,
    }).catch(() => {});
    throw ApiError.unauthorized('Email hoặc mật khẩu không chính xác', 'INVALID_CREDENTIALS');
  }
  // Zero-trust: chỉ tài khoản ACTIVE mới được đăng nhập.
  if (user.status !== USER_STATUS.ACTIVE) {
    if (user.status === USER_STATUS.SUSPENDED) {
      throw ApiError.forbidden('Tài khoản của bạn đã bị tạm khoá, vui lòng liên hệ quản trị viên', 'ACCOUNT_SUSPENDED');
    }
    throw ApiError.forbidden('Tài khoản của bạn đã bị vô hiệu hoá, vui lòng liên hệ quản trị viên', 'ACCOUNT_INACTIVE');
  }
  assertPortalAccess({ user, portalType });
  if (!user.isEmailVerified) {
    await issueOtp(user.email, user);
    const details = { email: user.email };

    throw new ApiError(
      403,
      'Tài khoản chưa được xác thực. Mã OTP mới đã được gửi tới email của bạn',
      'EMAIL_NOT_VERIFIED',
      details,
    );
  }

  // Nếu tài khoản có vai trò JUDGE, bắt buộc phải có trong danh sách trắng BGK
  await assertJudgeEligible(user);

  user.lastLoginAt = new Date();
  await user.save();

  assertPortalAccess({ user, portalType });
  const tokens = await tokenService.issueTokens(user, sessionMeta);

  // Gửi email cảnh báo đăng nhập (non-blocking)
  const loginInfo = {
    to: user.email,
    fullName: user.fullName,
    loginMethod: sessionMeta?.isMssvLogin ? 'MSSV' : 'PASSWORD',
    ipAddress: sessionMeta?.ip,
    userAgent: sessionMeta?.userAgent,
    loginAt: user.lastLoginAt,
    studentId: user.studentId,
    className: user.className,
  };
  mailerService.sendLoginAlertEmail(loginInfo).catch((err) =>
    console.error(`[Auth] Không gửi được email cảnh báo đăng nhập tới ${user.email}: ${err.message}`),
  );

  // Audit log: đăng nhập thành công
  createAuditLog({
    actor: user,
    action: AUDIT_ACTIONS.AUTH_LOGIN_SUCCESS,
    targetEntity: AUDIT_ENTITIES.USERS,
    targetId: user._id,
    newValues: { loginMethod: sessionMeta?.isMssvLogin ? 'MSSV' : 'PASSWORD', portalType },
    severity: AUDIT_SEVERITY.INFO,
    req: sessionMeta,
  }).catch(() => {});

  return { user, tokens };
};

/**
 * Đăng nhập Google OAuth2 (tài khoản Gmail trường @student.ctuet.edu.vn).
 * 1. Email CHƯA có trong DB -> tự tạo tài khoản student (isEmailVerified = true,
 *    authProvider = GOOGLE, MSSV trích xuất từ email) + gửi email chào mừng.
 * 2. Email ĐÃ có trong DB (nhà trường cấp sẵn) -> tự động ACCOUNT LINKING
 *    (gán googleId, isEmailVerified = true), KHÔNG tạo tài khoản trùng lặp.
 * 3. Email ngoài tên miền sinh viên và chưa được cấp tài khoản -> 403 DOMAIN_NOT_ALLOWED.
 */
const loginWithGoogle = async ({ idToken, portalType, sessionMeta } = {}) => {
  if (!isNonEmptyString(idToken)) {
    throw ApiError.badRequest('Thiếu "idToken" của Google trong body', 'MISSING_GOOGLE_ID_TOKEN');
  }

  const profile = await verifyGoogleIdToken(idToken.trim());
  if (!profile.emailVerified) {
    throw ApiError.unauthorized('Email Google chưa được xác thực', 'GOOGLE_EMAIL_NOT_VERIFIED');
  }
  const email = assertEmail(profile.email).toLowerCase();

  // Tìm tài khoản đã được Admin cấp (theo googleId hoặc email).
  const existingUser = await User.findOne({ $or: [{ googleId: profile.googleId }, { email }] });

  if (existingUser && existingUser.status !== USER_STATUS.ACTIVE) {
    throw ApiError.forbidden('Tài khoản của bạn đã bị khoá, vui lòng liên hệ quản trị viên', 'ACCOUNT_SUSPENDED');
  }

  let user = existingUser;
  let isNewUser = false;
  let isLinked = false;

  if (!user) {
    // STRICT ALLOWLIST: CHỈ sinh viên có trong StudentWhitelist (do Admin import) mới được
    // tự khởi tạo tài khoản. Mọi email khác (kể cả @student.ctuet.edu.vn ngoài danh sách,
    // hay JUDGE/MENTOR/ADMIN) đều bị chặn — KHÔNG ghi bản ghi rác vào User.
    const whitelistStudent = await whitelistService.findStudentByEmail(email);

    if (!whitelistStudent) {
      // Phân biệt thông điệp theo loại email để thân thiện nhưng vẫn từ chối tuyệt đối.
      if (isStudentEmail(email)) {
        throw ApiError.forbidden(
          'Tài khoản của bạn chưa có trong danh sách sinh viên được cấp quyền tham gia hệ thống. Vui lòng liên hệ Quản trị viên.',
          'ACCOUNT_NOT_AUTHORIZED',
        );
      }
      throw ApiError.forbidden(
        'Tài khoản chưa được Quản trị viên cấp quyền truy cập hệ thống.',
        'ACCOUNT_NOT_AUTHORIZED',
      );
    }

    // Chỉ tạo khi khớp CHÍNH XÁC email trong StudentWhitelist (đã lowercase).
    user = new User({
      email: whitelistStudent.email,
      authProvider: AUTH_PROVIDERS.GOOGLE,
      role: USER_ROLES.STUDENT,
      systemRole: USER_ROLES.STUDENT,
      status: USER_STATUS.ACTIVE,
      isEmailVerified: true,
      // Lấy đúng thông tin từ danh sách Admin import
      studentId: whitelistStudent.studentId,
      fullName: whitelistStudent.fullName,
      className: whitelistStudent.className ?? '',
      faculty: whitelistStudent.faculty ?? '',
      advisorEmail: whitelistStudent.advisorEmail ?? '',
      avatarUrl: profile.avatarUrl,
    });
    isNewUser = true;
  } else {
    // ACCOUNT LINKING: liên kết Google vào tài khoản đã được Admin cấp sẵn.
    // Giữ nguyên role, password hiện có, chỉ điền googleId, avatar (nếu trống), bật isEmailVerified.
    if (!user.googleId) {
      user.googleId = profile.googleId;
      isLinked = true;
    }
    if (!user.fullName && profile.fullName) user.fullName = profile.fullName;
    if (!user.avatarUrl && profile.avatarUrl) user.avatarUrl = profile.avatarUrl;
    user.isEmailVerified = true;
    // Không đổi authProvider nếu đã là LOCAL (có mật khẩu thủ công) — giữ nguyên để cho phép đăng nhập cả 2 cách.
  }

  assertPortalAccess({ user, portalType });
  user.lastLoginAt = new Date();
  await user.save();

  // Đánh dấu sinh viên đã kích hoạt trong StudentWhitelist (lần đầu khớp danh sách).
  if (isNewUser && user.studentId) {
    await whitelistService.markActivated(user.email);
  }

  // Nếu tài khoản có vai trò JUDGE, bắt buộc phải có trong danh sách trắng BGK
  await assertJudgeEligible(user);

  // Tài khoản sinh viên mới -> gửi email thông báo chào mừng qua Gmail trường
  if (isNewUser) {
    await mailerService.sendWelcomeEmail(user.email, { fullName: user.fullName, studentId: user.studentId }, user._id);
  }

  assertPortalAccess({ user, portalType });
  const tokens = await tokenService.issueTokens(user, sessionMeta);

  // Gửi email cảnh báo đăng nhập (non-blocking) - cho cả 2 trường hợp new user và linked user
  const loginInfo = {
    to: user.email,
    fullName: user.fullName,
    loginMethod: 'GOOGLE_OAUTH',
    ipAddress: sessionMeta?.ip,
    userAgent: sessionMeta?.userAgent,
    loginAt: user.lastLoginAt,
    studentId: user.studentId,
    className: user.className,
  };
  mailerService.sendLoginAlertEmail(loginInfo).catch((err) =>
    console.error(`[Auth] Không gửi được email cảnh báo đăng nhập tới ${user.email}: ${err.message}`),
  );

  // Audit log: đăng nhập thành công
  createAuditLog({
    actor: user,
    action: AUDIT_ACTIONS.AUTH_LOGIN_SUCCESS,
    targetEntity: AUDIT_ENTITIES.USERS,
    targetId: user._id,
    newValues: { loginMethod: 'GOOGLE_OAUTH', portalType, isNewUser, isLinked },
    severity: AUDIT_SEVERITY.INFO,
    req: sessionMeta,
  }).catch(() => {});

  return { user, tokens, isNewUser, isLinked };
};

/** Cấp lại access token từ refresh token (có rotation chống replay) */
const refreshSession = async ({ refreshToken, sessionMeta } = {}) => {
  assertRequired(refreshToken, 'refreshToken');
  return tokenService.rotateTokens(refreshToken.trim(), sessionMeta);
};

/** Thu hồi refresh token hiện tại, hoặc toàn bộ phiên nếu allSessions = true */
const logout = async ({ refreshToken, allSessions = false } = {}) => {
  assertRequired(refreshToken, 'refreshToken');
  const actorId = await tokenService.revokeSession(refreshToken.trim(), { allSessions: Boolean(allSessions) });
  return { revokedAll: Boolean(allSessions), actorId };
};

/** Change the local password without revoking active sessions. */
const changePassword = async (authenticatedUser, { currentPassword, newPassword } = {}) => {
  assertRequired(newPassword, 'newPassword');

  if (newPassword.length < 8) {
    throw ApiError.badRequest('Mật khẩu mới phải có tối thiểu 8 ký tự.', 'PASSWORD_TOO_SHORT');
  }
  if (!PASSWORD_COMPLEXITY_REGEX.test(newPassword)) {
    throw ApiError.badRequest(
      'Mật khẩu mới cần có chữ hoa, chữ thường, chữ số và ký tự đặc biệt.',
      'PASSWORD_COMPLEXITY',
    );
  }

  const user = await User.findById(authenticatedUser?._id).select('+password');
  if (!user) throw ApiError.notFound('Không tìm thấy tài khoản.', 'USER_NOT_FOUND');

  // Nếu user đã có passwordHash, bắt buộc kiểm tra mật khẩu hiện tại
  if (user.passwordHash) {
    assertRequired(currentPassword, 'currentPassword');
    if (!(await user.comparePassword(currentPassword))) {
      throw ApiError.unauthorized('Mật khẩu hiện tại không chính xác.', 'CURRENT_PASSWORD_INVALID');
    }
    if (currentPassword === newPassword) {
      throw ApiError.badRequest('Mật khẩu mới không được trùng với mật khẩu hiện tại.', 'PASSWORD_SAME_AS_OLD');
    }
  } else {
    // User chưa có mật khẩu (ví dụ tài khoản Google) - cho phép đặt mật khẩu mới mà không cần mật khẩu cũ
    if (currentPassword) {
      // Nếu client vẫn gửi currentPassword thì bỏ qua (hoặc có thể log warning)
      console.warn(`[changePassword] User ${user.email} has no password but currentPassword was provided, ignoring.`);
    }
  }

  user.password = newPassword;
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date();
  await user.save();
  return { changed: true, mustChangePassword: false };
};

/** Yêu cầu đặt lại mật khẩu: gửi email chứa token đặt lại mật khẩu */
const requestPasswordReset = async ({ email } = {}) => {
  const normalizedEmail = assertEmail(email);

  const user = await User.findOne({ email: normalizedEmail });
  // Luôn trả về thành công để không lộ thông tin email có tồn tại hay không (security by obscurity)
  if (!user) {
    return { sent: true };
  }

  // Tạo token đặt lại mật khẩu
  const resetToken = tokenService.signPasswordResetToken(user._id);
  const resetLink = `${env.corsOrigin}/auth/reset-password?token=${resetToken}`;

  // Gửi email đặt lại mật khẩu
  await mailerService.sendResetPasswordEmail(user.email, { fullName: user.fullName }, resetLink, tokenService.PASSWORD_RESET_TOKEN_EXPIRES_MINUTES, user._id);

  return { sent: true };
};

/** Đặt lại mật khẩu bằng token từ email */
const resetPassword = async ({ token, newPassword } = {}) => {
  assertRequired(token, 'token');
  assertRequired(newPassword, 'newPassword');

  if (newPassword.length < 8) {
    throw ApiError.badRequest('Mật khẩu mới phải có tối thiểu 8 ký tự.', 'PASSWORD_TOO_SHORT');
  }
  if (!PASSWORD_COMPLEXITY_REGEX.test(newPassword)) {
    throw ApiError.badRequest(
      'Mật khẩu mới cần có chữ hoa, chữ thường, chữ số và ký tự đặc biệt.',
      'PASSWORD_COMPLEXITY',
    );
  }

  // Xác thực token
  let userId;
  try {
    userId = tokenService.verifyPasswordResetToken(token);
  } catch {
    throw ApiError.badRequest('Token đặt lại mật khẩu không hợp lệ hoặc đã hết hạn', 'INVALID_RESET_TOKEN');
  }

  const user = await User.findById(userId).select('+password');
  if (!user) throw ApiError.notFound('Không tìm thấy tài khoản.', 'USER_NOT_FOUND');
  if (user.status !== USER_STATUS.ACTIVE) {
    throw ApiError.forbidden('Tài khoản của bạn đã bị khoá, vui lòng liên hệ quản trị viên', 'ACCOUNT_SUSPENDED');
  }

  // Cho phép tài khoản Google (có googleId) đặt mật khẩu mới
  // Không cần kiểm tra mật khẩu cũ vì đây là luồng "quên mật khẩu"
  user.password = newPassword;
  await user.save();

  // Thu hồi tất cả refresh token để buộc đăng nhập lại (bảo mật)
  await tokenService.revokeAllSessions(user._id);

  return { changed: true };
};

module.exports = {
  assertPortalAccess,
  verifyOtp,
  login,
  loginWithGoogle,
  refreshSession,
  logout,
  changePassword,
  requestPasswordReset,
  resetPassword,
};
