const express = require("express");
const Log = require("../models/Log");

const router = express.Router();

const ALLOWED_LEVELS = ["INFO", "WARNING", "CRITICAL"];
const FAILED_LOGIN_THRESHOLD = 3;

// GET /api/logs - Return log entries (newest first), with optional ?level= filter
router.get("/", async (req, res) => {
  try {
    const filter = {};
    const requestedLevel = req.query.level ? req.query.level.toUpperCase() : "";

    if (requestedLevel && requestedLevel !== "ALL") {
      if (!ALLOWED_LEVELS.includes(requestedLevel)) {
        return res.status(400).json({
          error: "Invalid level filter. Use ALL, INFO, WARNING, or CRITICAL.",
        });
      }
      filter.level = requestedLevel;
    }

    const logs = await Log.find(filter).sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    console.error("Error fetching logs:", err.message);
    res.status(500).json({ error: "Failed to fetch logs." });
  }
});

// GET /api/logs/stats - Return severity counts and suspicious-activity alerts
router.get("/stats", async (req, res) => {
  try {
    const [total, info, warning, critical, recentFailedLogins] =
      await Promise.all([
        Log.countDocuments(),
        Log.countDocuments({ level: "INFO" }),
        Log.countDocuments({ level: "WARNING" }),
        Log.countDocuments({ level: "CRITICAL" }),
        Log.find({ eventType: "LOGIN_FAILED" })
          .sort({ createdAt: -1 })
          .limit(200),
      ]);

    // Count failed login events per source (username or IP)
    const failedCountsBySource = {};
    for (const entry of recentFailedLogins) {
      const key = entry.source;
      failedCountsBySource[key] = (failedCountsBySource[key] || 0) + 1;
    }

    const alerts = [];
    for (const [source, count] of Object.entries(failedCountsBySource)) {
      if (count >= FAILED_LOGIN_THRESHOLD) {
        alerts.push({
          source,
          failedAttempts: count,
          message: `Multiple failed login attempts detected from ${source} (${count} attempts).`,
        });
      }
    }

    res.json({
      total,
      info,
      warning,
      critical,
      suspiciousActivity: {
        detected: alerts.length > 0,
        alerts,
      },
    });
  } catch (err) {
    console.error("Error fetching log stats:", err.message);
    res.status(500).json({ error: "Failed to fetch log statistics." });
  }
});

// POST /api/logs - Add a demo log entry
router.post("/", async (req, res) => {
  try {
    const { level, message, source, eventType } = req.body;
    const normalizedLevel = level ? String(level).toUpperCase() : "INFO";

    if (!ALLOWED_LEVELS.includes(normalizedLevel)) {
      return res.status(400).json({
        error: "Level must be INFO, WARNING, or CRITICAL.",
      });
    }

    if (!message || !source) {
      return res.status(400).json({
        error: "Both message and source are required.",
      });
    }

    const newLog = await Log.create({
      level: normalizedLevel,
      message: String(message).trim(),
      source: String(source).trim(),
      eventType: eventType ? String(eventType).trim().toUpperCase() : "GENERAL",
    });

    res.status(201).json(newLog);
  } catch (err) {
    console.error("Error creating log:", err.message);
    res.status(500).json({ error: "Failed to create log entry." });
  }
});

module.exports = router;
