require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Log = require("./models/Log");
const logRoutes = require("./routes/logRoutes");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/api/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: "ok",
    service: "logwatch-server",
    database: dbConnected ? "connected" : "disconnected",
  });
});

// Log API routes
app.use("/api/logs", logRoutes);

// Seed sample logs only if the collection is empty
async function seedSampleLogs() {
  const existingCount = await Log.countDocuments();
  if (existingCount > 0) {
    console.log(`Database already has ${existingCount} logs. Skipping seed.`);
    return;
  }

  const now = Date.now();
  const minutesAgo = (mins) => new Date(now - mins * 60 * 1000);

  const sampleLogs = [
    {
      level: "INFO",
      message: "Web server service started successfully.",
      source: "web-server-01",
      eventType: "SERVICE_STARTED",
      createdAt: minutesAgo(90),
    },
    {
      level: "INFO",
      message: "Successful login for user admin.",
      source: "admin",
      eventType: "LOGIN_SUCCESS",
      createdAt: minutesAgo(75),
    },
    {
      level: "WARNING",
      message: "Failed login attempt for user root.",
      source: "192.168.1.45",
      eventType: "LOGIN_FAILED",
      createdAt: minutesAgo(40),
    },
    {
      level: "WARNING",
      message: "Failed login attempt for user root.",
      source: "192.168.1.45",
      eventType: "LOGIN_FAILED",
      createdAt: minutesAgo(38),
    },
    {
      level: "WARNING",
      message: "Failed login attempt for user admin.",
      source: "192.168.1.45",
      eventType: "LOGIN_FAILED",
      createdAt: minutesAgo(36),
    },
    {
      level: "WARNING",
      message: "High CPU usage detected (89% for 5 minutes).",
      source: "worker-node-02",
      eventType: "HIGH_CPU",
      createdAt: minutesAgo(20),
    },
    {
      level: "CRITICAL",
      message: "Suspicious access attempt to /etc/shadow blocked.",
      source: "203.0.113.77",
      eventType: "SUSPICIOUS_ACCESS",
      createdAt: minutesAgo(5),
    },
    {
      level: "WARNING",
      message: "Failed login attempt due to expired password.",
      source: "j.smith",
      eventType: "LOGIN_FAILED",
      createdAt: minutesAgo(2),
    },
  ];

  await Log.insertMany(sampleLogs);
  console.log(`Seeded ${sampleLogs.length} sample logs.`);
}

async function startServer() {
  if (!MONGO_URI) {
    console.error("Missing MONGO_URI environment variable.");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB.");

    await seedSampleLogs();

    app.listen(PORT, () => {
      console.log(`LogWatch server listening on port ${PORT}.`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

startServer();
