/**
 * ONBOARDS — Authenticated Real-Time Synchronization Hub (Server-Sent Events)
 * Role-scoped channels:
 * - 'admin' channel: receives platform-wide activity, registrations, bookings, listing updates
 * - 'user:<id>' channel: receives only that user's booking updates, notifications, profile updates
 * - 'public' channel (optional): receives public seat/listing updates without private PII
 */
const clients = new Set();

function addClient(req, res) {
  const user = req.user;
  if (!user) {
    res.status(401).json({ error: 'Authentication required for real-time stream.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const client = {
    id: `${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: user.id,
    role: user.role,
    res
  };
  clients.add(client);

  // Send initial connected event
  sendRaw(client, 'connected', {
    role: user.role,
    userId: user.id,
    timestamp: new Date().toISOString()
  });

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      cleanup();
    }
  }, 25000);

  const cleanup = () => {
    clearInterval(heartbeat);
    clients.delete(client);
  };

  req.on('close', cleanup);
  req.on('error', cleanup);
}

function sendRaw(client, eventName, payload) {
  try {
    client.res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    clients.delete(client);
  }
}

function emitToAdmins(eventName, payload) {
  const data = { ...payload, timestamp: new Date().toISOString() };
  for (const c of clients) {
    if (c.role === 'admin') {
      sendRaw(c, eventName, data);
    }
  }
}

function emitToUser(userId, eventName, payload) {
  if (!userId) return;
  const target = Number(userId);
  const data = { ...payload, timestamp: new Date().toISOString() };
  for (const c of clients) {
    if (Number(c.userId) === target) {
      sendRaw(c, eventName, data);
    }
  }
}

function emitPublicCatalogUpdate(payload) {
  const data = { ...payload, timestamp: new Date().toISOString() };
  for (const c of clients) {
    sendRaw(c, 'catalog_update', data);
  }
}

function getStats() {
  return { connectedClients: clients.size };
}

module.exports = {
  addClient,
  emitToAdmins,
  emitToUser,
  emitPublicCatalogUpdate,
  getStats
};
