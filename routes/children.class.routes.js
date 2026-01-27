const express = require("express");
const router = express.Router();
const pool = require("../db");
const { authMiddleware } = require("../middlewares/auth");

// GET /api/children/class/myclass
router.get("/myclass", authMiddleware, async (req, res) => {
  try {
    // 🔍 LOG 1: ดูข้อมูลที่ได้จาก token
    console.log("REQ.USER FROM TOKEN =", req.user);

    // อนุญาตเฉพาะครู
    if (!req.user || req.user.role !== "teacher") {
      console.log("❌ ROLE NOT TEACHER");
      return res.status(403).json({ error: "forbidden" });
    }

    const teacher_id = req.user.teacher_id;

    // 🔍 LOG 2: ดู teacher_id ชัด ๆ
    console.log("TEACHER_ID =", teacher_id);

    if (!teacher_id) {
      console.log("❌ TEACHER_ID MISSING");
      return res.status(400).json({ error: "teacher_id missing in token" });
    }

    // หา classroom ของครู
    const [trows] = await pool.query(
      "SELECT classroom_id FROM teachers WHERE teacher_id = ?",
      [teacher_id]
    );

    console.log("TEACHER ROW =", trows);

    if (!trows.length || !trows[0].classroom_id) {
      console.log("❌ NO CLASSROOM FOR TEACHER");
      return res.status(404).json({ error: "teacher has no classroom" });
    }

    const classroom_id = trows[0].classroom_id;
    console.log("CLASSROOM_ID =", classroom_id);

    // ดึงเด็กในห้อง
const [rows] = await pool.query(
  `
  SELECT
    child_id,
    child_code,
    prefix,
    first_name,
    last_name,
    nickname,
    DATE_FORMAT(birth_date, '%Y-%m-%d') AS birth_date,
    ethnicity,
    nationality,
    note
  FROM children
  WHERE classroom_id = ?
  ORDER BY first_name, last_name
  `,
  [classroom_id]
);
    console.log("CHILDREN COUNT =", rows.length);

    return res.json({
      ok: true,
      classroom_id,
      rows
    });
  } catch (err) {
    console.error("❌ ERROR /children/class/myclass:", err);
    return res.status(500).json({ error: "failed to fetch children" });
  }
});

module.exports = router;
