console.log("🔥 RUNNING VERCEL SERVERLESS 🔥");

require("dotenv").config();
const express = require("express");

const app = express();

/* ===== Dynamic CORS ===== */
const allowed = [
  "https://childcare-projectforn.vercel.app",
  "https://childcare-projectforn-njx4r8rho-rapeephat-chomphats-projects.vercel.app",
  "http://localhost:5173"
];

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (allowed.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const authRoutes = require("./routes/auth.routes");
app.use("/api/auth", authRoutes);

app.get("/ping", (req, res) => {
  res.json({ ok: true, platform: "vercel" });
});

module.exports = app;
