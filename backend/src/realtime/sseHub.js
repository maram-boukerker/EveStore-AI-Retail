/**
 * In-process SSE fan-out (single Node instance). Phase 2: Redis pub/sub for multi-instance.
 */

const clientsByUserId = new Map();

const registerSseClient = (userId, res) => {
  if (!clientsByUserId.has(userId)) {
    clientsByUserId.set(userId, new Set());
  }
  clientsByUserId.get(userId).add(res);
};

const unregisterSseClient = (userId, res) => {
  const set = clientsByUserId.get(userId);
  if (!set) {
    return;
  }
  set.delete(res);
  if (set.size === 0) {
    clientsByUserId.delete(userId);
  }
};

const publishToUser = (userId, payload) => {
  const set = clientsByUserId.get(userId);
  if (!set || set.size === 0) {
    return;
  }
  const line = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) {
    if (res.writableEnded) {
      set.delete(res);
      continue;
    }
    try {
      res.write(line);
    } catch {
      set.delete(res);
    }
  }
};

const publishToUsers = (userIds, payload) => {
  const seen = new Set();
  for (const uid of userIds) {
    if (!uid || seen.has(uid)) {
      continue;
    }
    seen.add(uid);
    publishToUser(uid, payload);
  }
};

module.exports = {
  registerSseClient,
  unregisterSseClient,
  publishToUser,
  publishToUsers,
};
