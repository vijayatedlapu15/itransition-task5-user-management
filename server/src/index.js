
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const prisma = require("./lib/prisma");

const app = express();

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.use(cors({
  origin: CLIENT_URL,
}));

app.use(express.json());

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));

app.get("/", (req, res) => {
  res.type("html").send(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="google-site-verification" content="CFD2tTdgF0aiAPJTVB5BhDF3Tdf448iYHQFBM6Rjr_U" />
        <title>Task 5 User Management API</title>
      </head>
      <body>
        <h1>Task 5 User Management API is running</h1>
      </body>
    </html>
  `);
});

app.get("/api/test-db", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      message: "Database connected successfully!",
    });
  } catch (error) {
    console.error("Database health check error:", error);

    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

// Handle invalid JSON requests
app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      message: "Invalid JSON request body",
    });
  }

  next(error);
});

async function startServer() {
  try {
    await prisma.$connect();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

async function shutdown() {
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
