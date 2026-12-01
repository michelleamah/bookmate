// A small in-memory rate limiter: at most `max` requests per `windowMs` for each key
// (an IP address, or a user id once someone is logged in). Enough for one server;
// several servers would need a shared store such as Redis.
const rateLimit = ({ windowMs, max, key = (req) => req.ip, message = 'Too many tries. Please wait a few minutes.' }) => {
  const hits = new Map(); // key -> timestamps of recent requests

  return (req, res, next) => {
    const now = Date.now();
    const id = key(req);
    const recent = (hits.get(id) ?? []).filter((time) => now - time < windowMs);
    if (recent.length >= max) {
      res.set('Retry-After', Math.ceil((recent[0] + windowMs - now) / 1000));
      return res.status(429).json({ error: message });
    }
    recent.push(now);
    hits.set(id, recent);
    // Forget keys that have gone quiet so the map can't grow forever
    if (hits.size > 10000) for (const [k, times] of hits) if (now - times.at(-1) >= windowMs) hits.delete(k);
    next();
  };
};

module.exports = { rateLimit };
