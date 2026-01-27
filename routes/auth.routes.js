const express = require("express");
const router = express.Router();
const pool = require("../db");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "secret123";

/* =========================
   CORS Preflight (Vercel)
========================= */
router.options("/*", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "https://childcare-projectforn.vercel.app");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  return res.sendStatus(200);
});

/* =========================
   LOGIN (NO HASH)
========================= */
router.post("/login", async (req, res) => {
  // CORS header
  res.setHeader("Access-Control-Allow-Origin", "https://childcare-projectforn.vercel.app");

  const { username, password } = req.body;

  try {
    const [users] = await pool.query(
      "SELECT * FROM users WHERE username = ? AND password = ?",
      [username, password]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
    }

    const user = users[0];

    let teacher_id = null;
    let parent_id = null;

    if (user.role === "teacher") {
      const [t] = await pool.query(
        "SELECT teacher_id FROM teachers WHERE user_id = ?",
        [user.user_id]
      );
      teacher_id = t[0]?.teacher_id || null;
    }

    if (user.role === "parent") {
      const [p] = await pool.query(
        "SELECT parent_id FROM parents WHERE user_id = ?",
        [user.user_id]
      );
      parent_id = p[0]?.parent_id || null;
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        role: user.role,
        center_id: user.center_id,
        teacher_id,
        parent_id
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        user_id: user.user_id,
        username: user.username,
        role: user.role,
        center_id: user.center_id,
        teacher_id,
        parent_id
      }
    });

  } catch (err) {
    console.error("login error:", err);
    res.status(500).json({ error: "server error" });
  }
});

/* =========================
   REGISTER (NO HASH)
========================= */
router.post("/register", async (req, res) => {
  // CORS header
  res.setHeader("Access-Control-Allow-Origin", "https://childcare-projectforn.vercel.app");

  const {
    username,
    password,
    prefix,
    first_name,
    last_name,
    phone,
    email
  } = req.body;

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [exists] = await conn.query(
      "SELECT user_id FROM users WHERE username = ?",
      [username]
    );

    if (exists.length > 0) {
      await conn.rollback();
      return res.status(400).json({ error: "username already exists" });
    }

    const [userRes] = await conn.query(
      `
      INSERT INTO users (username, password, role)
      VALUES (?, ?, 'parent')
      `,
      [username, password]
    );

    const userId = userRes.insertId;

    const [parentRes] = await conn.query(
      `
      INSERT INTO parents (user_id, prefix, first_name, last_name, phone, email)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        userId,
        prefix || null,
        first_name || null,
        last_name || null,
        phone || null,
        email || null
      ]
    );

    const parentId = parentRes.insertId;

    await conn.query(
      "UPDATE users SET parent_id = ? WHERE user_id = ?",
      [parentId, userId]
    );

    await conn.commit();
    res.json({ ok: true });

  } catch (err) {
    await conn.rollback();
    console.error("register error:", err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
