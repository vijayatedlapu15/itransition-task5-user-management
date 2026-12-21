
const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const router = express.Router();
const prisma = require("../lib/prisma");
const { sendVerificationEmail } = require("../utils/email");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Register a new user
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !EMAIL_PATTERN.test(email.trim()) ||
      typeof password !== "string" ||
      !password.trim()
    ) {
      return res.status(400).json({
        message: "Please enter a valid name, email and password",
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: hashedPassword,
        verificationToken,
        status: "unverified",
      },
    });

    // Send verification email
    try {
      await sendVerificationEmail(user.email, verificationToken);
    } catch (emailError) {
      console.error("Verification email error:", emailError);

      // Remove the account if the email could not be sent
      try {
        await prisma.user.deleteMany({
          where: { id: user.id },
        });
      } catch (cleanupError) {
        console.error("Registration cleanup error:", cleanupError);
      }

      return res.status(500).json({
        message: "Could not send verification email. Please try registering again.",
      });
    }

    res.status(201).json({
      message: "Registration successful. Email verification is pending.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    console.error("Registration error:", error);

    res.status(500).json({
      message: "Registration failed",
    });
  }
});

// Verify email address
router.get("/verify/:token", async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { verificationToken: req.params.token },
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired verification link",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        message: "This account is blocked",
      });
    }

    if (user.status === "unverified") {
      return res.status(403).json({
        message: "Please verify your email before logging in",
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        status: "active",
        verificationToken: null,
      },
    });

    res.json({
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Verification error:", error);

    res.status(500).json({
      message: "Verification failed",
    });
  }
});

// Login a user
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !EMAIL_PATTERN.test(email.trim()) ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Please enter a valid email and password",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        message: "Your account is blocked",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Login failed",
    });
  }
});

module.exports = router;
