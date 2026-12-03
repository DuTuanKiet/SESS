const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { sha256 } = require('../utils/security');
const { TOKEN_TYPES, USER_STATUS } = require('../utils/constants');

const PASSWORD_RESET_TOKEN_EXPIRES_MINUTES = 15;

const signAccessToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, type: TOKEN_TYPES.ACCESS }, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiresIn,
  });

const signRefreshToken = (user) =>
  jwt.sign({ sub: user.id, type: TOKEN_TYPES.REFRESH, jti: crypto.randomUUID() }, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn,
  });

/** Lỗi JWT (sai chữ ký / hết hạn) được Error Middleware xử lý tập trung */
const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, env.jwt.accessSecret);
  if (payload.type !== TOKEN_TYPES.ACCESS) {
    throw ApiError.unauthorized('Token không hợp lệ để truy cập tài nguyên', 'INVALID_ACCESS_TOKEN');
  }
  return payload;
};

const verifyRefreshToken = (token) => {
  const payload = jwt.verify(token, env.jwt.refreshSecret);
  if (payload.type !== TOKEN_TYPES.REFRESH) {
    throw ApiError.unauthorized('Token không hợp lệ để làm mới phiên đăng nhập', 'INVALID_REFRESH_TOKEN');
  }
  return payload;
};

const toTokenResponse = (accessToken, refreshToken) => ({
  tokenType: 'Bearer',
  accessToken,
  refreshToken,
  accessTokenExpiresIn: env.jwt.accessExpiresIn,
  refreshTokenExpiresIn: env.jwt.refreshExpiresIn,
});

/** Ghi hash refresh token vào user, chỉ giữ tối đa N phiên gần nhất */
const storeRefreshToken = (userId, refreshToken, sessionMeta = {}) =>
  User.updateOne(
    { _id: userId },
    {
      $push: {
        refreshTokens: {
          $each: [
            {
              tokenHash: sha256(refreshToken),
              userAgent: sessionMeta.userAgent ?? '',
              ip: sessionMeta.ip ?? '',
              createdAt: new Date(),
            },
          ],
          $sort: { createdAt: 1 },
          $slice: -env.sessions.maxActive,
        },
      },
    },
  );

/** Cấp cặp access/refresh token mới và lưu phiên đăng nhập */
const issueTokens = async (user, sessionMeta = {}) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await storeRefreshToken(user._id, refreshToken, sessionMeta);
  return toTokenResponse(accessToken, refreshToken);
};

/**
 * Refresh token rotation: token cũ bị thu hồi ngay khi cấp token mới
 * => token bị đánh cắp cũng không thể dùng lại.
 */
const rotateTokens = async (refreshToken, sessionMeta = {}) => {
  const payload = verifyRefreshToken(refreshToken);
  const tokenHash = sha256(refreshToken);

  const user = await User.findOne({ _id: payload.sub, 'refreshTokens.tokenHash': tokenHash });
  if (!user) {
    throw ApiError.unauthorized('Phiên đăng nhập không tồn tại hoặc đã bị thu hồi', 'SESSION_REVOKED');
  }
  if (user.status !== USER_STATUS.ACTIVE) {
    // Thu hồi toàn bộ phiên khi tài khoản không còn hiệu lực (kể cả JWT/refresh còn hạn).
    await User.updateOne({ _id: user._id }, { $set: { refreshTokens: [] } });
    throw ApiError.forbidden(
      user.status === USER_STATUS.SUSPENDED
        ? 'Tài khoản của bạn đã bị tạm khoá'
        : 'Tài khoản của bạn đã bị vô hiệu hoá',
      user.status === USER_STATUS.SUSPENDED ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_INACTIVE',
    );
  }

  const newRefreshToken = signRefreshToken(user);
  const rotation = await User.updateOne({
    _id: user._id,
    status: USER_STATUS.ACTIVE,
    'refreshTokens.tokenHash': tokenHash,
  }, {
    $set: {
      'refreshTokens.$.tokenHash': sha256(newRefreshToken),
      'refreshTokens.$.userAgent': sessionMeta.userAgent ?? '',
      'refreshTokens.$.ip': sessionMeta.ip ?? '',
      'refreshTokens.$.createdAt': new Date(),
    },
  });
  if (!rotation.modifiedCount) {
    throw ApiError.unauthorized('Phiên đăng nhập không tồn tại hoặc đã bị thu hồi', 'SESSION_REVOKED');
  }
  return { user, tokens: toTokenResponse(signAccessToken(user), newRefreshToken) };
};

/** Thu hồi 1 phiên (logout) hoặc toàn bộ phiên (allSessions) */
const revokeSession = async (refreshToken, { allSessions = false } = {}) => {
  const payload = verifyRefreshToken(refreshToken);

  const tokenHash = sha256(refreshToken);
  const update = allSessions
    ? { $set: { refreshTokens: [] } }
    : { $pull: { refreshTokens: { tokenHash } } };
  const result = await User.updateOne({ _id: payload.sub, 'refreshTokens.tokenHash': tokenHash }, update);
  return result.modifiedCount ? payload.sub : null;
};

/** Dùng khi tài khoản bị SUSPENDED - cắt toàn bộ phiên đăng nhập */
const revokeAllSessions = (userId) => User.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });

/**
 * Tạo JWT token đặt lại mật khẩu (chứa userId và loại token).
 * Token ký bằng JWT_ACCESS_SECRET, hạn dùng ngắn (15 phút).
 */
const signPasswordResetToken = (userId) =>
  jwt.sign(
    { sub: userId, type: 'PASSWORD_RESET' },
    env.jwt.accessSecret,
    { expiresIn: `${PASSWORD_RESET_TOKEN_EXPIRES_MINUTES}m` },
  );

/**
 * Xác thực JWT token đặt lại mật khẩu.
 * Trả về userId nếu hợp lệ, ném lỗi nếu sai/hết hạn.
 */
const verifyPasswordResetToken = (token) => {
  const payload = jwt.verify(token, env.jwt.accessSecret);
  if (payload.type !== 'PASSWORD_RESET') {
    throw ApiError.unauthorized('Token đặt lại mật khẩu không hợp lệ', 'INVALID_RESET_TOKEN');
  }
  return payload.sub;
};

module.exports = {
  signAccessToken,
  verifyAccessToken,
  verifyRefreshToken,
  issueTokens,
  rotateTokens,
  revokeSession,
  revokeAllSessions,
  signPasswordResetToken,
  verifyPasswordResetToken,
  PASSWORD_RESET_TOKEN_EXPIRES_MINUTES,
};
