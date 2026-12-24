
async function sendVerificationEmail(email, token) {
  const verificationUrl =
    `${process.env.SERVER_URL || "http://localhost:5000"}/api/auth/verify/${token}`;
  console.log("GMAIL_SCRIPT_URL:", process.env.GMAIL_SCRIPT_URL);
  console.log("GMAIL_SCRIPT_SECRET exists:", Boolean(process.env.GMAIL_SCRIPT_SECRET));
  try {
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

    const responseText = await response.text();

    console.log("Email service HTTP status:", response.status);
    console.log("Email service response:", responseText);

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error("Email service returned invalid JSON");
    }

    if (!response.ok || result.error || !result.success) {
      throw new Error(result.error || "Failed to send verification email");
    }

    return result;
  } catch (error) {
    console.error("Verification email sending failed:", error.message);
    throw error;
  }
}

module.exports = { sendVerificationEmail };
