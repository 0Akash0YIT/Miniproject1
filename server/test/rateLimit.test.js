const assert = require("node:assert/strict");
const { test } = require("node:test");
const createRateLimiter = require("../middleware/rateLimit");

function createResponse() {
  const listeners = new Map();
  return {
    statusCode: 200,
    setHeader() {},
    once(event, listener) {
      listeners.set(event, listener);
    },
    finish() {
      listeners.get("finish")?.();
    },
    status(status) {
      this.statusCode = status;
      return { json() {} };
    },
  };
}

test("rate limiter rejects requests beyond its configured window", () => {
  const limiter = createRateLimiter({
    windowMs: 10000,
    max: 2,
    keyGenerator: () => "rate-limit-test",
  });
  let allowed = 0;
  const blockedResponse = createResponse();
  let retryAfter;
  blockedResponse.setHeader = (name, value) => {
    if (name === "Retry-After") retryAfter = value;
  };
  const next = () => {
    allowed += 1;
  };

  limiter({}, createResponse(), next);
  limiter({}, createResponse(), next);
  limiter({}, blockedResponse, next);

  assert.equal(allowed, 2);
  assert.equal(blockedResponse.statusCode, 429);
  assert.ok(Number(retryAfter) > 0);
});

test("successful responses do not consume the login attempt allowance", () => {
  const limiter = createRateLimiter({
    windowMs: 10000,
    max: 1,
    keyGenerator: () => "successful-login-rate-limit-test",
    skipSuccessfulRequests: true,
  });
  let allowed = 0;
  const next = () => {
    allowed += 1;
  };

  const successfulResponse = createResponse();
  limiter({}, successfulResponse, next);
  successfulResponse.finish();

  const failedResponse = createResponse();
  limiter({}, failedResponse, next);
  failedResponse.status(401);
  failedResponse.finish();

  const blockedResponse = createResponse();
  limiter({}, blockedResponse, next);

  assert.equal(allowed, 2);
  assert.equal(blockedResponse.statusCode, 429);
});

test("separate rate limiters keep independent counters for the same IP", () => {
  const firstLimiter = createRateLimiter({
    windowMs: 10000,
    max: 1,
    keyGenerator: () => "shared-ip-test",
  });
  const secondLimiter = createRateLimiter({
    windowMs: 10000,
    max: 1,
    keyGenerator: () => "shared-ip-test",
  });
  let firstAllowed = 0;
  let secondAllowed = 0;

  firstLimiter({}, createResponse(), () => {
    firstAllowed += 1;
  });
  firstLimiter({}, createResponse(), () => {
    firstAllowed += 1;
  });
  secondLimiter({}, createResponse(), () => {
    secondAllowed += 1;
  });

  assert.equal(firstAllowed, 1);
  assert.equal(secondAllowed, 1);
});
