const express = require("express");
const router = express.Router();
const pool = require("../db");
const { authMiddleware } = require("../middlewares/auth");

/* =============================
   GET: รายการหัวข้อประเมิน (20 ข้อ)
============================= */
router.get("/items", authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT item_id, item_no, description
      FROM development_items
      ORDER BY item_no
    `);

    res.json(rows);
  } catch (err) {
    console.error("GET /development/items error:", err);
    res.status(500).json({ error: "server error" });
  }
});

/* =============================
   POST: บันทึกผลประเมินพัฒนาการ
============================= */
router.post("/", authMiddleware, async (req, res) => {
  const conn = await pool.getConnection();

  try {
    if (req.user.role !== "parent") {
      return res.status(403).json({ error: "forbidden" });
    }

    const { child_id, results } = req.body;
    const parent_id = req.user.parent_id;

    if (!child_id || !Array.isArray(results) || results.length === 0) {
      return res.status(400).json({ error: "invalid payload" });
    }

    /* นับจำนวนข้อที่ได้ระดับ 3 (ทำได้สม่ำเสมอ) */
    const totalGood = results.filter(r => r.level_id === 3).length;

    /* คำนวณระดับพัฒนาการ */
    let resultLevel = "";
    if (totalGood >= 15) {
      resultLevel = "สมวัย";
    } else if (totalGood >= 10) {
      resultLevel = "ควรส่งเสริมเพิ่มเติม";
    } else {
      resultLevel = "ควรปรึกษาครูหรือผู้เชี่ยวชาญ";
    }

    await conn.beginTransaction();

    /* 1. บันทึกหัวการประเมิน */
    const [assessRes] = await conn.query(
      `
      INSERT INTO development_assessments
      (child_id, parent_id, assessment_date, total_good, result_level, created_at)
      VALUES (?, ?, CURDATE(), ?, ?, NOW())
      `,
      [child_id, parent_id, totalGood, resultLevel]
    );

    const assessmentId = assessRes.insertId;

    /* 2. บันทึกรายข้อ */
    for (const r of results) {
      await conn.query(
        `
        INSERT INTO development_results
        (assessment_id, item_id, level_id)
        VALUES (?, ?, ?)
        `,
        [assessmentId, r.item_id, r.level_id]
      );
    }

    await conn.commit();

    res.json({
      ok: true,
      assessment_id: assessmentId,
      total_good: totalGood,
      result_level: resultLevel
    });

  } catch (err) {
    await conn.rollback();
    console.error("POST /development error:", err);
    res.status(500).json({ error: "server error" });
  } finally {
    conn.release();
  }
});
router.get("/child/:childId/progress", authMiddleware, async (req, res) => {
  try {
    const { childId } = req.params;

    // parent ดูได้เฉพาะลูกตัวเอง
    if (req.user.role === "parent") {
      const [[rel]] = await pool.query(
        `SELECT 1 FROM relation WHERE parent_id = ? AND child_id = ?`,
        [req.user.parent_id, childId]
      );
      if (!rel) return res.status(403).json({ error: "forbidden" });
    }

    const [rows] = await pool.query(
      `
      SELECT
        assessment_date,
        total_good,
        result_level
      FROM development_assessments
      WHERE child_id = ?
      ORDER BY assessment_date
      `,
      [childId]
    );

    res.json(rows);
  } catch (err) {
    console.error("progress error:", err);
    res.status(500).json({ error: "server error" });
  }
});

/* =============================
   ADMIN: สรุประดับพัฒนาการ (Dashboard)
============================= */
// GET /api/admin/development/summary
router.get("/admin/summary", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "forbidden" });
    }

    /* ===== พัฒนาการ ===== */
    const [levels] = await pool.query(`
      SELECT result_level, COUNT(*) total
      FROM development_assessments
      GROUP BY result_level
    `);

    /* ===== เพศ ===== */
    const [gender] = await pool.query(`
      SELECT gender, COUNT(*) total
      FROM children
      GROUP BY gender
    `);

    /* ===== ห้องเรียน ===== */
    const [classrooms] = await pool.query(`
      SELECT c.classroom_name, COUNT(ch.child_id) total
      FROM classrooms c
      LEFT JOIN children ch ON ch.classroom_id = c.classroom_id
      GROUP BY c.classroom_id
    `);

    res.json({
      levels,
      gender,
      classrooms
    });

  } catch (err) {
    console.error("development summary error:", err);
    res.status(500).json({ error: "server error" });
  }
});


module.exports = router;
