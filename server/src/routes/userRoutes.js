const express = require("express");
const authenticate = require("../middleware/auth");

const router = express.Router();
const prisma = require("../lib/prisma");

// IMPORTANT: Remove invalid and duplicate user IDs.
// NOTE: Trim IDs before sending them to the database.
// NOTA BENE: Only non-empty string IDs are accepted.
function getUniqIdValue(value) {
  const ids = Array.isArray(value) ? value : [value];

  return [
    ...new Set(
      ids
        .filter((id) => typeof id === "string")
        .map((id) => id.trim())
        .filter(Boolean)
    ),
  ];
}

// Get all users, sorted by last login.
router.get("/", authenticate, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: [
        { lastLogin: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        lastLogin: true,
        createdAt: true,
      },
    });

    return res.json(users);
  } catch (error) {
    console.error("Fetch users error:", error);

    return res.status(500).json({
      message: "Could not fetch users",
    });
  }
});

// Block selected users, including the currently logged-in user.
router.post("/block", authenticate, async (req, res) => {
  try {
    const ids = getUniqIdValue(req.body?.ids);

    if (!ids.length) {
      return res.status(400).json({
        message: "Select users first",
      });
    }

    const result = await prisma.user.updateMany({
      where: { id: { in: ids } },
      data: { status: "blocked" },
    });

    return res.json({
      message: "Selected users blocked",
      count: result.count,
    });
  } catch (error) {
    console.error("Block users error:", error);

    return res.status(500).json({
      message: "Block operation failed",
    });
  }
});

// Unblock selected users and restore their correct status.
router.post("/unblock", authenticate, async (req, res) => {
  try {
    const ids = getUniqIdValue(req.body?.ids);

    if (!ids.length) {
      return res.status(400).json({
        message: "Select users first",
      });
    }

    const blockedUsers = await prisma.user.findMany({
      where: {
        id: { in: ids },
        status: "blocked",
      },
      select: {
        id: true,
        verificationToken: true,
      },
    });

    const activeUserIds = blockedUsers
      .filter((user) => user.verificationToken === null)
      .map((user) => user.id);

    const unverifiedUserIds = blockedUsers
      .filter((user) => user.verificationToken !== null)
      .map((user) => user.id);

    const results = await prisma.$transaction([
      prisma.user.updateMany({
        where: { id: { in: activeUserIds } },
        data: { status: "active" },
      }),
      prisma.user.updateMany({
        where: { id: { in: unverifiedUserIds } },
        data: { status: "unverified" },
      }),
    ]);

    return res.json({
      message: "Selected users unblocked",
      count: results[0].count + results[1].count,
    });
  } catch (error) {
    console.error("Unblock users error:", error);

    return res.status(500).json({
      message: "Unblock operation failed",
    });
  }
});

// Physically delete selected users, including the current user.
router.post("/delete", authenticate, async (req, res) => {
  try {
    const ids = getUniqIdValue(req.body?.ids);

    if (!ids.length) {
      return res.status(400).json({
        message: "Select users first",
      });
    }

    const result = await prisma.user.deleteMany({
      where: { id: { in: ids } },
    });

    return res.json({
      message: "Selected users deleted",
      count: result.count,
    });
  } catch (error) {
    console.error("Delete users error:", error);

    return res.status(500).json({
      message: "Delete operation failed",
    });
  }
});

// Physically delete all unverified users.
router.delete("/unverified", authenticate, async (req, res) => {
  try {
    const result = await prisma.user.deleteMany({
      where: { status: "unverified" },
    });

    return res.json({
      message: "Unverified users deleted",
      count: result.count,
    });
  } catch (error) {
    console.error("Delete unverified users error:", error);

    return res.status(500).json({
      message: "Could not delete unverified users",
    });
  }
});

module.exports = router;