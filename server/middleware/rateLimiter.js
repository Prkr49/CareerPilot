/**
 * Simple, production-grade in-memory rate limiter middleware.
 * Limits incoming requests per IP within a specified time window.
 * 
 * @param {number} windowMs - Time window in milliseconds
 * @param {number} maxRequests - Maximum allowed requests per IP in the window
 * @param {string} message - Custom error message when limit is exceeded
 */
const rateLimiter = ({ windowMs = 15 * 60 * 1000, maxRequests = 10, message = "Too many requests, please try again later." }) => {
  const requestsMap = new Map();

  // Periodically clean up old rate limit entries every 5 minutes to keep memory usage low
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [ip, data] of requestsMap.entries()) {
      if (now - data.startTime > windowMs) {
        requestsMap.delete(ip);
      }
    }
  }, 5 * 60 * 1000);
  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const now = Date.now();

    if (!requestsMap.has(ip)) {
      requestsMap.set(ip, { count: 1, startTime: now });
      return next();
    }

    const data = requestsMap.get(ip);

    if (now - data.startTime < windowMs) {
      if (data.count >= maxRequests) {
        return res.status(429).json({ msg: message });
      }
      data.count += 1;
      return next();
    } else {
      // Reset window
      requestsMap.set(ip, { count: 1, startTime: now });
      return next();
    }
  };
};

module.exports = rateLimiter;
