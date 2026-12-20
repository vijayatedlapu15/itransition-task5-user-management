
const nodemailer = require("nodemailer");

const SMTP_PORT = Number(process.env.SMTP_PORT || 587);

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendVerificationEmail(email, token) {
  const verificationUrl =
    `${process.env.SERVER_URL || "http://localhost:5000"}/api/auth/verify/${token}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Verify your email address",
    text: `Please verify your email address using this link: ${verificationUrl}`,
    html: `
      <h2>Email Verification</h2>
      <p>Thank you for registering.</p>
      <p>Click the link below to verify your email address:</p>
      <a href="${verificationUrl}">Verify Email</a>
      <p>If you did not create this account, please ignore this email.</p>
    `,
  });
}

module.exports = { sendVerificationEmail };
