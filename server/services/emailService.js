const nodemailer = require("nodemailer");

let sentToday = 0;
let sentDate = "";

function getEmailConfig() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !EMAIL_FROM) return null;

  const port = Number(SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid port number.");
  }

  const dailyLimit = Number(process.env.EMAIL_DAILY_LIMIT || 5);
  if (!Number.isInteger(dailyLimit) || dailyLimit < 1) {
    throw new Error("EMAIL_DAILY_LIMIT must be a positive whole number.");
  }

  return {
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    from: EMAIL_FROM,
    dailyLimit,
  };
}

function isEmailConfigured() {
  return Boolean(getEmailConfig());
}

async function sendPasswordResetEmail(user, resetToken) {
  const config = getEmailConfig();
  if (!config) {
    const error = new Error("Password reset email is not configured.");
    error.status = 503;
    throw error;
  }

  const today = new Date().toISOString().slice(0, 10);
  if (sentDate !== today) {
    sentDate = today;
    sentToday = 0;
  }
  if (sentToday >= config.dailyLimit) {
    const error = new Error("The daily password reset email limit has been reached.");
    error.status = 429;
    throw error;
  }

  const appUrl = process.env.APP_URL || "http://localhost:5173";
  const resetUrl = new URL("/reset-password", appUrl);
  resetUrl.searchParams.set("token", resetToken);
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
  });

  await transporter.sendMail({
    from: config.from,
    to: user.email,
    subject: "Reset your TravelMate password",
    text: `Hello ${user.fullName},\n\nUse this secure link to reset your TravelMate password. It expires in one hour:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
  });
  sentToday += 1;
}

module.exports = { isEmailConfigured, sendPasswordResetEmail };
