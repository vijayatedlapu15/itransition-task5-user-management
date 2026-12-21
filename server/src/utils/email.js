async function sendVerificationEmail(email, token) {
  const verificationUrl =
    `${process.env.SERVER_URL || "http://localhost:5000"}/api/auth/verify/${token}`;

  const response = await fetch(process.env.GMAIL_SCRIPT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      secret: process.env.GMAIL_SCRIPT_SECRET,
      to: email,
      subject: "Verify your email address",
      text: `Please verify your email address: ${verificationUrl}`,
      html: `
        <h2>Email Verification</h2>
        <p>Thank you for registering.</p>
        <a href="${verificationUrl}">Verify Email</a>
      `,
    }),
  });

  const result = await response.json();

  if (!response.ok || result.error || !result.success) {
    throw new Error(result.error || "Failed to send verification email");
  }

  return result;
}

module.exports = { sendVerificationEmail };