const MAX_BUCKETS = 10000;

function createRateLimiter({
  windowMs,
  max,
  message = "Too many requests. Please try again later.",
  keyGenerator = (req) => req.ip || req.socket.remoteAddress || "unknown",
  skipSuccessfulRequests = false,
}) {
  const buckets = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = String(keyGenerator(req));
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    if (bucket.count >= max) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
      return res.status(429).json({ success: false, message });
    }

    bucket.count += 1;
    if (skipSuccessfulRequests) {
      res.once("finish", () => {
        if (res.statusCode < 400 && buckets.get(key) === bucket) {
          bucket.count = Math.max(0, bucket.count - 1);
        }
      });
    }

    if (buckets.size > MAX_BUCKETS) {
      for (const [bucketKey, value] of buckets) {
        if (value.resetAt <= now) buckets.delete(bucketKey);
      }
      while (buckets.size > MAX_BUCKETS) {
        buckets.delete(buckets.keys().next().value);
      }
    }

    return next();
  };
}

module.exports = createRateLimiter;
