/**
 * ONBORDS 2.0 — MiniRedis RESP2 TCP Client (src/services/miniredis.js)
 * Compatible with MiniRedis (Java RESP2 server on 127.0.0.1:6379) and standard Redis.
 * Never sends AUTH unless MINIREDIS_PASSWORD is explicitly configured.
 * Fails gracefully so ONBORDS falls back to DB otp_tokens when MiniRedis is offline.
 */
const net = require('net');

const HOST = process.env.MINIREDIS_HOST || '127.0.0.1';
const PORT = Number(process.env.MINIREDIS_PORT || 6379);
const PASSWORD = process.env.MINIREDIS_PASSWORD || '';
const ENABLED = process.env.MINIREDIS_ENABLED !== 'false';
const TIMEOUT_MS = Number(process.env.MINIREDIS_TIMEOUT_MS || 1500);

function encodeCommand(args) {
  let out = `*${args.length}\r\n`;
  for (const arg of args) {
    const str = String(arg);
    const byteLen = Buffer.byteLength(str, 'utf8');
    out += `$${byteLen}\r\n${str}\r\n`;
  }
  return out;
}

function parseResp(buffer) {
  const str = buffer.toString('utf8');
  if (!str.length) return { incomplete: true };
  const prefix = str[0];
  const firstCrlf = str.indexOf('\r\n');
  if (firstCrlf === -1) return { incomplete: true };

  if (prefix === '+') {
    return { value: str.slice(1, firstCrlf), rest: firstCrlf + 2 };
  }
  if (prefix === '-') {
    return { error: new Error(str.slice(1, firstCrlf)), rest: firstCrlf + 2 };
  }
  if (prefix === ':') {
    return { value: Number(str.slice(1, firstCrlf)), rest: firstCrlf + 2 };
  }
  if (prefix === '$') {
    const len = Number(str.slice(1, firstCrlf));
    if (len === -1) return { value: null, rest: firstCrlf + 2 };
    const start = firstCrlf + 2;
    const needed = start + len + 2;
    if (buffer.length < needed) return { incomplete: true };
    return {
      value: buffer.slice(start, start + len).toString('utf8'),
      rest: needed
    };
  }
  if (prefix === '*') {
    const count = Number(str.slice(1, firstCrlf));
    if (count === -1) return { value: null, rest: firstCrlf + 2 };
    let offset = firstCrlf + 2;
    const arr = [];
    for (let i = 0; i < count; i++) {
      const sub = parseResp(buffer.slice(offset));
      if (sub.incomplete) return { incomplete: true };
      if (sub.error) return sub;
      arr.push(sub.value);
      offset += sub.rest;
    }
    return { value: arr, rest: offset };
  }
  return { error: new Error(`Unexpected RESP prefix: ${prefix}`) };
}

function sendSingleCommand(args) {
  if (!ENABLED) {
    return Promise.reject(new Error('MiniRedis disabled via MINIREDIS_ENABLED=false'));
  }

  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;
    let chunks = Buffer.alloc(0);
    let authed = !PASSWORD;

    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (err) reject(err);
      else resolve(val);
    };

    socket.setTimeout(TIMEOUT_MS);
    socket.on('timeout', () => finish(new Error('MiniRedis connection timed out')));
    socket.on('error', (err) => finish(err));

    socket.connect(PORT, HOST, () => {
      if (!authed) {
        socket.write(encodeCommand(['AUTH', PASSWORD]));
      } else {
        socket.write(encodeCommand(args));
      }
    });

    socket.on('data', (chunk) => {
      chunks = Buffer.concat([chunks, chunk]);
      const parsed = parseResp(chunks);
      if (parsed.incomplete) return;
      if (parsed.error) return finish(parsed.error);

      if (!authed) {
        authed = true;
        chunks = chunks.slice(parsed.rest);
        socket.write(encodeCommand(args));
        return;
      }

      finish(null, parsed.value);
    });
  });
}

async function ping() {
  const res = await sendSingleCommand(['PING']);
  return res === 'PONG';
}

async function setEx(key, seconds, value) {
  return sendSingleCommand(['SETEX', key, String(seconds), String(value)]);
}

async function get(key) {
  return sendSingleCommand(['GET', key]);
}

async function del(key) {
  return sendSingleCommand(['DEL', key]);
}

async function incr(key) {
  return sendSingleCommand(['INCR', key]);
}

async function expire(key, seconds) {
  return sendSingleCommand(['EXPIRE', key, String(seconds)]);
}

async function ttl(key) {
  return sendSingleCommand(['TTL', key]);
}

async function isAvailable() {
  if (!ENABLED) return false;
  try {
    return await ping();
  } catch {
    return false;
  }
}

module.exports = {
  HOST,
  PORT,
  ENABLED,
  ping,
  setEx,
  get,
  del,
  incr,
  expire,
  ttl,
  isAvailable
};
