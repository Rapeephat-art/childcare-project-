console.log("🔥 RUNNING SERVER.JS FILE 🔥");

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure upload dir exists
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Helper
function safeRequireRoute(relPath) {
  try {
    const route = require(relPath);
    return route;
  } catch (err) {
    console.error(`[routes] failed loading ${relPath}:`, err.message);
    return null;
  }
}

// Load routes
const authRoutes           = safeRequireRoute('./routes/auth.routes');
const announcementsRoutes  = safeRequireRoute('./routes/announcements.routes');
const filesRoutes          = safeRequireRoute('./routes/files.routes');
const enrollmentsRoutes    = safeRequireRoute('./routes/enrollments.routes');
const teacherRoutes        = safeRequireRoute('./routes/teacher.routes');
const admissionRoutes      = safeRequireRoute('./routes/admissions.routes');
const measurementsRoutes   = safeRequireRoute('./routes/measurements.routes');
const healthRoutes         = safeRequireRoute('./routes/health.routes');
const brushingsRoutes      = safeRequireRoute('./routes/brushings.routes');
const milkRoutes           = safeRequireRoute('./routes/milk.routes');
const lunchRoutes          = safeRequireRoute('./routes/lunch.routes');
const lunchEatingRoutes    = safeRequireRoute('./routes/lunchEating.routes');
const adminUsersRoutes     = safeRequireRoute('./routes/admin.users.routes');
const childrenClassRoutes  = safeRequireRoute('./routes/children.class.routes');
const dailyMenuRoutes = safeRequireRoute('./routes/daily.menu.routes');
const centersRoutes = require("./routes/centers.routes");
const { count } = require('console');
const developmentRoutes = safeRequireRoute('./routes/development.routes');
const childrenRoutes = safeRequireRoute('./routes/children.routes');
const adminDevelopmentRoutes = safeRequireRoute('./routes/admin.development.routes');
const adminDashboardRoutes = require("./routes/admin.dashboard.routes");
const adminRoutes = require("./routes/admin.routes");
const teacherMenuRoutes = safeRequireRoute("./routes/teacher.menu.routes");

// Register routes — no duplicates, no override
if (authRoutes)           app.use('/api/auth', authRoutes);
if (childrenClassRoutes)  app.use('/api/children/class', childrenClassRoutes); // <-- แยก path
if (announcementsRoutes)  app.use('/api/announcements', announcementsRoutes);
if (filesRoutes)          app.use('/api/files', filesRoutes);
if (enrollmentsRoutes)    app.use('/api/enrollments', enrollmentsRoutes);
if (teacherRoutes)        app.use('/api/teacher', teacherRoutes);
if (admissionRoutes)      app.use('/api/admission', admissionRoutes);
if (measurementsRoutes)   app.use('/api/measurements', measurementsRoutes);
if (healthRoutes)         app.use('/api/health', healthRoutes);
if (brushingsRoutes)      app.use('/api/brushings', brushingsRoutes);
if (milkRoutes)           app.use('/api/milk', milkRoutes);
if (lunchRoutes)          app.use('/api/lunch', lunchRoutes);
if (lunchEatingRoutes)    app.use('/api/lunch-eating', lunchEatingRoutes);
if (adminUsersRoutes)     app.use('/api/admin/users', adminUsersRoutes);
if (developmentRoutes) app.use('/api/development', developmentRoutes);
if (dailyMenuRoutes) app.use('/api/daily-menu', dailyMenuRoutes);
if (centersRoutes)        app.use("/api/centers", centersRoutes); 
if (childrenRoutes) app.use('/api/children', childrenRoutes);
if (adminDevelopmentRoutes) app.use('/api/admin/development', adminDevelopmentRoutes);
if (adminDashboardRoutes) app.use('/api/admin/dashboard', adminDashboardRoutes);
if (adminRoutes) app.use('/api/admin', adminRoutes);
if (teacherMenuRoutes) app.use("/api/teacher", teacherMenuRoutes);

// Health check
app.get('/ping', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
