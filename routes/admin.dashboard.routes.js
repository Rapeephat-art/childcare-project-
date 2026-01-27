const express = require("express");
const router = express.Router();
const pool = require("../db");
const { authMiddleware } = require("../middlewares/auth");

/* ==================================================
   Dashboard: สรุปผลประเมินพัฒนาการ แยกตามห้อง
   - นับเด็กที่มีผลประเมินแล้ว
   - ใช้ DISTINCT child_id
================================================== */
router.get("/dashboard/development-summary", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "forbidden" });
    }

    const [rows] = await pool.query(`
      SELECT
        cl.classroom_id,
        cl.name AS classroom_name,
        COUNT(DISTINCT da.assessment_id) AS assessment_count
      FROM classrooms cl
      LEFT JOIN children c ON c.classroom_id = cl.classroom_id
      LEFT JOIN development_assessments da ON da.child_id = c.child_id
      GROUP BY cl.classroom_id, cl.name
      ORDER BY cl.name
    `);

    res.json(rows);
  } catch (err) {
    console.error("development summary error:", err);
    res.status(500).json({ error: "server error" });
  }
});
/* =========================
   สรุปจำนวนเด็ก (รวม / ชาย / หญิง)
========================= */
router.get(
  "/children-count",
  authMiddleware,
  async (req, res) => {
    try {
      console.log("REQ.USER =", req.user);
      console.log("CENTER_ID FROM TOKEN =", req.user.center_id);

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "forbidden" });
      }

      const centerId = req.user.center_id;

      const [rows] = await pool.query(
        `
        SELECT
          COUNT(c.child_id) AS total,
          SUM(CASE WHEN c.prefix = 'เด็กชาย' THEN 1 ELSE 0 END) AS boys,
          SUM(CASE WHEN c.prefix = 'เด็กหญิง' THEN 1 ELSE 0 END) AS girls
        FROM children c
        JOIN classrooms cl ON cl.classroom_id = c.classroom_id
        WHERE cl.center_id = ?
        `,
        [centerId]
      );

      res.json(rows[0]);
    } catch (err) {
      console.error("children-count error:", err);
      res.status(500).json({ error: "server error" });
    }
  }
);



module.exports = router;
