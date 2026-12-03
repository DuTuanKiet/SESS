const { randomUUID } = require('node:crypto');
const { authenticate } = require('../middlewares/authMiddleware');

const subscribers = new Set();
const MAX_SUBSCRIBERS = 200;
const HEARTBEAT_MS = 20_000;

function userScope(user) {
  return { id: String(user.id || user._id), role: String(user.role || user.systemRole).toLowerCase() };
}

async function authorized(subscription) {
  if (!subscription.scope) return true;
  try {
    await authenticate(subscription.req, subscription.res, () => {});
    const scope = userScope(subscription.req.user);
    return scope.id === subscription.scope.id && scope.role === subscription.scope.role;
  } catch {
    return false;
  }
}

function subscribeStream(req, res, scope = null) {
  if (subscribers.size >= MAX_SUBSCRIBERS) return res.sendStatus(503);
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  const subscription = { req, res, scope };
  subscribers.add(subscription);
  const heartbeat = setInterval(async () => {
    if (!(await authorized(subscription))) return res.end();
    if (!res.destroyed && !res.writableEnded && !res.write(': heartbeat\n\n')) res.destroy();
  }, HEARTBEAT_MS);
  heartbeat.unref();
  res.once('close', () => {
    clearInterval(heartbeat);
    subscribers.delete(subscription);
  });
  res.write(': heartbeat\n\n');
}

function subscribe(req, res) {
  return subscribeStream(req, res);
}

function subscribeNotifications(req, res) {
  return subscribeStream(req, res, userScope(req.user));
}

function message(resourceType) {
  const id = randomUUID();
  const eventType = resourceType + '.changed';
  const data = JSON.stringify({ eventId: id, eventType, resourceType, occurredAt: new Date().toISOString() });
  return 'id: ' + id + '\nevent: ' + eventType + '\ndata: ' + data + '\n\n';
}

function write(res, frame) {
  if (!res.destroyed && !res.writableEnded && !res.write(frame)) res.destroy();
}

function publish() {
  const frame = message('news');
  for (const { res, scope } of subscribers) {
    if (!scope) write(res, frame);
  }
}

function publishNotification(recipientId, recipientRole) {
  const frame = message('notifications');
  const id = String(recipientId || '');
  const role = String(recipientRole || '').toLowerCase();
  for (const subscription of subscribers) {
    const { res, scope } = subscription;
    if (!scope || scope.id !== id || (scope.role !== 'admin' && scope.role !== role)) continue;
    void authorized(subscription).then((allowed) => {
      if (allowed) write(res, frame);
      else res.end();
    });
  }
}

function closeStreams() {
  for (const { res } of subscribers) res.end();
}

module.exports = { subscribe, publish, subscribeNotifications, publishNotification, closeStreams };
