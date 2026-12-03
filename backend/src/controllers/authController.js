const authService = require('../services/authService');
const mailerService = require('../services/mailerService');
const { logAuditAction } = require('../utils/audit');
const { USER_ROLES, AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');

/** Thông tin phiên đăng nhập đi kèm refresh token để quản lý thiết bị */
const getSessionMeta = (req) => ({ userAgent: req.get('user-agent') ?? '', ip: req.ip ?? '' });

/** Xác định trang đích sau đăng nhập theo vai trò người dùng */
const redirectPathByRole = (role) => {
  const r = String(role || '').toLowerCase();
  const map = {
    [USER_ROLES.JUDGE]: '/judge/assignments',
    [USER_ROLES.TEACHER]: '/advisor',
    [USER_ROLES.MENTOR]: '/advisor',
    [USER_ROLES.STUDENT]: '/student',
    [USER_ROLES.ADMIN]: '/admin',
  };
  return map[r] || '/';
};

const verifyOtp = async (req, res) => {
  const data = await authService.verifyOtp({ ...req.body, sessionMeta: getSessionMeta(req) });

  if (data.user && typeof data.user === 'object') {
    data.user.mustChangePassword = Boolean(data.user.mustChangePassword);
  }

  const userRole = data.user?.role || data.user?.systemRole || '';
  data.redirectPath = redirectPathByRole(userRole);

  res.status(200).json({ success: true, message: 'Xác thực email thành công.', data });
};

const login = async (req, res) => {
  const data = await authService.login({ ...req.body, sessionMeta: getSessionMeta(req) });

  // Trả rõ cờ bắt buộc đổi mật khẩu ở lần đăng nhập kế tiếp (nếu Admin cấp lại MK)
  if (data.user && typeof data.user === 'object') {
    data.user.mustChangePassword = Boolean(data.user.mustChangePassword);
  }

  // Thêm redirectPath để frontend điều hướng tự động sau khi đăng nhập
  const userRole = data.user?.role || data.user?.systemRole || '';
  data.redirectPath = redirectPathByRole(userRole);

  // Non-blocking login notification email (professional template; IP/UA normalized in mailerService)
  (async () => {
    try {
      await mailerService.sendLoginNotificationEmail(data.user.email, {
        fullName: data.user.fullName || data.user.name,
        studentId: data.user.studentId || data.user.studentCode,
        className: data.user.className || data.user.class,
        loginAt: new Date(),
        ip: req.ip || req.headers['x-forwarded-for'],
        userAgent: req.get('user-agent'),
      });
    } catch (e) {
      console.error('Login notify email failed:', e.message);
    }
  })();

  res.status(200).json({ success: true, message: 'Đăng nhập thành công.', data });

  // Ghi nhật ký đăng nhập (tất cả 4 vai trò), không chặn luồng chính nếu lỗi
  (async () => {
    try {
      await logAuditAction({
        actor: data.user,
        action: AUDIT_ACTIONS.LOGIN,
        targetEntity: AUDIT_ENTITIES.USERS,
        targetId: data.user._id,
        actorRole: data.user.role || data.user.systemRole,
        ipAddress: req.ip || req.headers['x-forwarded-for'],
        req,
        reason: 'Đăng nhập vào hệ thống',
        severity: 'INFO',
      });
    } catch (e) {
      console.error('[Audit] Ghi log LOGIN thất bại:', e.message);
    }
  })();
};

const loginWithGoogle = async (req, res) => {
  const data = await authService.loginWithGoogle({ ...req.body, sessionMeta: getSessionMeta(req) });

  if (data.user && typeof data.user === 'object') {
    data.user.mustChangePassword = Boolean(data.user.mustChangePassword);
  }

  let message = 'Đăng nhập Google thành công.';
  if (data.isNewUser) message = 'Đã tạo tài khoản mới và đăng nhập bằng Google thành công.';
  else if (data.isLinked) message = 'Đã tự động liên kết Google vào tài khoản hiện có và đăng nhập thành công.';

  // Thêm redirectPath để frontend điều hướng tự động theo vai trò (đồng bộ với login thường)
  const userRole = data.user?.role || data.user?.systemRole || '';
  data.redirectPath = redirectPathByRole(userRole);

  (async () => {
    try {
      await mailerService.sendLoginNotificationEmail(data.user.email, {
        fullName: data.user.fullName || data.user.name,
        studentId: data.user.studentId || data.user.studentCode,
        className: data.user.className || data.user.class,
        loginAt: new Date(),
        ip: req.ip || req.headers['x-forwarded-for'],
        userAgent: req.get('user-agent'),
      });
    } catch (e) { console.error('Login notify email failed:', e.message); }
  })();

  res.status(200).json({ success: true, message, data });

  // Ghi nhật ký đăng nhập Google (tất cả 4 vai trò), không chặn luồng chính nếu lỗi
  (async () => {
    try {
      await logAuditAction({
        actor: data.user,
        action: AUDIT_ACTIONS.LOGIN,
        targetEntity: AUDIT_ENTITIES.USERS,
        targetId: data.user._id,
        actorRole: data.user.role || data.user.systemRole,
        ipAddress: req.ip || req.headers['x-forwarded-for'],
        req,
        reason: 'Đăng nhập bằng Google OAuth',
        severity: 'INFO',
      });
    } catch (e) {
      console.error('[Audit] Ghi log LOGIN (Google) thất bại:', e.message);
    }
  })();
};

const refreshToken = async (req, res) => {
  const data = await authService.refreshSession({ ...req.body, sessionMeta: getSessionMeta(req) });
  res.status(200).json({ success: true, message: 'Làm mới phiên đăng nhập thành công.', data });
};

const logout = async (req, res) => {
  const { actorId, ...data } = await authService.logout(req.body);
  res.status(200).json({
    success: true,
    message: data.revokedAll ? 'Đã đăng xuất khỏi tất cả thiết bị.' : 'Đã đăng xuất.',
    data,
  });

  // Ghi nhật ký đăng xuất (tất cả 4 vai trò), không chặn luồng chính nếu lỗi
  (async () => {
    try {
      await logAuditAction({
        actor: (await require('../models/User').findById(actorId).select('email fullName role systemRole').lean()) ?? actorId,
        action: AUDIT_ACTIONS.LOGOUT,
        targetEntity: AUDIT_ENTITIES.USERS,
        targetId: actorId,
        ipAddress: req.ip || req.headers['x-forwarded-for'],
        req,
        reason: 'Đăng xuất khỏi hệ thống',
        severity: 'INFO',
      });
    } catch (e) {
      console.error('[Audit] Ghi log LOGOUT thất bại:', e.message);
    }
  })();
};

const getMe = async (req, res) => {
  const user = req.user;
  if (user && typeof user === 'object') {
    user.mustChangePassword = Boolean(user.mustChangePassword);
  }
  res.status(200).json({ success: true, data: user });
};

const handleChangePassword = async (req, res) => {
  const data = await authService.changePassword(req.user, req.body);
  res.status(200).json({
    success: true,
    message: 'Đổi mật khẩu thành công.',
    data,
  });
};

const requestPasswordReset = async (req, res) => {
  const data = await authService.requestPasswordReset(req.body);
  // Luôn trả về thành công để không lộ thông tin email có tồn tại hay không
  res.status(200).json({
    success: true,
    message: 'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi.',
    data,
  });
};

const resetPassword = async (req, res) => {
  const data = await authService.resetPassword(req.body);
  res.status(200).json({
    success: true,
    message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.',
    data,
  });
};

module.exports = { verifyOtp, login, loginWithGoogle, refreshToken, logout, getMe, handleChangePassword, requestPasswordReset, resetPassword };
