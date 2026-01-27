console.log("🔥 RUNNING VERCEL SERVERLESS 🔥");

require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();

/* ===== Dynamic CORS (รองรับ domain จริง + preview) ===== */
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

/* ❌ ห้ามใช้ uploads บน Vercel
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
*/

// helper
function safeRequireRoute(relPath) {
  try {
    return require(relPath);
  } catch (err) {
    console.error(`[routes] failed loading ${relPath}:`, err.message);
    return null;
  }
}

/* ===== Routes ===== */
const authRoutes           = safeRequireRoute("../routes/auth.routes");
const announcementsRoutes  = safeRequireRoute("../routes/announcements.routes");
const filesRoutes          = safeRequireRoute("../routes/files.routes");
const enrollmentsRoutes    = safeRequireRoute("../routes/enrollments.routes");
const teacherRoutes        = safeRequireRoute("../routes/teacher.routes");
const admissionRoutes      = safeRequireRoute("../routes/admissions.routes");
const measurementsRoutes   = safeRequireRoute("../routes/measurements.routes");
const healthRoutes         = safeRequireRoute("../routes/health.routes");
const brushingsRoutes      = safeRequireRoute("../routes/brushings.routes");
const milkRoutes           = safeRequireRoute("../routes/milk.routes");
const lunchRoutes          = safeRequireRoute("../routes/lunch.routes");
const lunchEatingRoutes    = safeRequireRoute("../routes/lunchEating.routes");
const adminUsersRoutes     = safeRequireRoute("../routes/admin.users.routes");
const childrenClassRoutes  = safeRequireRoute("../routes/children.class.routes");
const dailyMenuRoutes      = safeRequireRoute("../routes/daily.menu.routes");
const centersRoutes        = safeRequireRoute("../routes/centers.routes");
const developmentRoutes    = safeRequireRoute("../routes/development.routes");
const childrenRoutes       = safeRequireRoute("../routes/children.routes");
const adminDevelopmentRoutes = safeRequireRoute("../routes/admin.development.routes");
const adminDashboardRoutes = safeRequireRoute("../routes/admin.dashboard.routes");
const adminRoutes          = safeRequireRoute("../routes/admin.routes");
const teacherMenuRoutes    = safeRequireRoute("../routes/teacher.menu.routes");

/* ===== Register ===== */
if (authRoutes)           app.use("/api/auth", authRoutes);
if (childrenClassRoutes)  app.use("/api/children/class", childrenClassRoutes);
if (announcementsRoutes)  app.use("/api/announcements", announcementsRoutes);
if (filesRoutes)          app.use("/api/files", filesRoutes);
if (enrollmentsRoutes)    app.use("/api/enrollments", enrollmentsRoutes);
if (teacherRoutes)        app.use("/api/teacher", teacherRoutes);
if (admissionRoutes)      app.use("/api/admission", admissionRoutes);
if (measurementsRoutes)   app.use("/api/measurements", measurementsRoutes);
if (healthRoutes)         app.use("/api/health", healthRoutes);
if (brushingsRoutes)      app.use("/api/brushings", brushingsRoutes);
if (milkRoutes)           app.use("/api/milk", milkRoutes);
if (lunchRoutes)          app.use("/api/lunch", lunchRoutes);
if (lunchEatingRoutes)    app.use("/api/lunch-eating", lunchEatingRoutes);
if (adminUsersRoutes)     app.use("/api/admin/users", adminUsersRoutes);
if (developmentRoutes)    app.use("/api/development", developmentRoutes);
if (dailyMenuRoutes)      app.use("/api/daily-menu", dailyMenuRoutes);
if (centersRoutes)        app.use("/api/centers", centersRoutes);
if (childrenRoutes)       app.use("/api/children", childrenRoutes);
if (adminDevelopmentRoutes) app.use("/api/admin/development", adminDevelopmentRoutes);
if (adminDashboardRoutes) app.use("/api/admin/dashboard", adminDashboardRoutes);
if (adminRoutes)          app.use("/api/admin", adminRoutes);
if (teacherMenuRoutes)    app.use("/api/teacher/menu", teacherMenuRoutes);

/* ===== Health check ===== */
app.get("/ping", (req, res) => {
  res.json({ ok: true, platform: "vercel" });
});

/* ❌ ห้าม app.listen */
module.exports = app;
