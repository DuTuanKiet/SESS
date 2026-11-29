const { AsyncLocalStorage } = require('node:async_hooks');

const requestContext = new AsyncLocalStorage();

/**
 * Middleware gắn Express request vào AsyncLocalStorage cho toàn bộ cycle của request.
 * Dùng để lấy IP / user-agent / requestId trong utils/audit.js mà không truyền req qua
 * 15+ chữ ký hàm service.
 */
const requestContextMiddleware = (req, res, next) => {
  requestContext.run({ req }, next);
};

/**
 * Lấy Express request của request đang chạy (trong AsyncLocalStorage).
 * Trả null nếu gọi ngoài bối cảnh request.
 */
const getCurrentRequest = () => {
  const store = requestContext.getStore();
  return store && store.req ? store.req : null;
};

module.exports = { requestContext, requestContextMiddleware, getCurrentRequest };
