const express = require("express");
const router = express.Router();
const pool = require("../db");
const { authMiddleware } = require("../middlewares/auth");

/* =============================
   GET: ลูกของผู้ปกครอง (ของตัวเอง)
============================= */
router.get("/my", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "parent") {
      return res.status(403).json({ error: "forbidden" });
    }

    const parentId = req.user.parent_id;

    if (!parentId) {
      return res.json([]);
    }

 const [rows] = await pool.query(
  `
  SELECT 
    c.child_id,
    c.prefix,
    c.first_name,
    c.last_name,
    c.nickname,
    c.birth_date,
    c.citizen_id,
    c.ethnicity,
    c.nationality,
    c.religion,

    r.relationship,
    r.is_primary
  FROM relation r
  JOIN children c ON c.child_id = r.child_id
  WHERE r.parent_id = ?
  ORDER BY r.is_primary DESC
  `,
  [parentId]
);
    res.json(rows);

  } catch (err) {
    console.error("children/my error:", err);
    res.status(500).json({ error: "server error" });
  }
});

module.exports = router;
