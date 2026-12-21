
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendVerificationEmail(email, token) {
  const verificationUrl =
    `${process.env.SERVER_URL || "http://localhost:5000"}/api/auth/verify/${token}`;

  const { data, error } = await resend.emails.send({
    from: "Task 5 User Management <onboarding@resend.dev>",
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

  if (error) {
    throw new Error(error.message || "Failed to send verification email");
  }

  return data;
}

module.exports = { sendVerificationEmail };
