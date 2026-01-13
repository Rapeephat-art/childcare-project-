const express = require("express");
const router = express.Router();
const pool = require("../db");
const { authMiddleware } = require("../middlewares/auth");

/* GET เมนูของครู (ตาม center) */
router.get("/daily-menu", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ error: "forbidden" });
    }

    const center_id = req.user.center_id;
    const teacher_id = req.user.teacher_id;

    const [rows] = await pool.query(
      `
      SELECT *
      FROM daily_menu
      WHERE center_id = ?
      ORDER BY menu_date DESC
      `,
      [center_id]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server error" });
  }
});

/* CREATE / UPDATE */
router.post("/daily-menu", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ error: "forbidden" });
    }

    const {
      menu_date,
      main_menu,
      stir_menu,
      soup_menu,
      fried_menu,
      dessert_menu,
      note
    } = req.body;

    const center_id = req.user.center_id;
    const teacher_id = req.user.teacher_id;

    const [exists] = await pool.query(
      "SELECT daily_menu_id FROM daily_menu WHERE menu_date = ? AND center_id = ?",
      [menu_date, center_id]
    );

    if (exists.length > 0) {
      await pool.query(
        `
        UPDATE daily_menu SET
          main_menu = ?, stir_menu = ?, soup_menu = ?,
          fried_menu = ?, dessert_menu = ?, note = ?,
          teacher_id = ?, updated_at = NOW()
        WHERE menu_date = ? AND center_id = ?
        `,
        [
          main_menu,
          stir_menu,
          soup_menu,
          fried_menu,
          dessert_menu,
          note,
          teacher_id,
          menu_date,
          center_id
        ]
      );
    } else {
      await pool.query(
        `
        INSERT INTO daily_menu
        (center_id, teacher_id, menu_date, main_menu, stir_menu, soup_menu, fried_menu, dessert_menu, note, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `,
        [
          center_id,
          teacher_id,
          menu_date,
          main_menu,
          stir_menu,
          soup_menu,
          fried_menu,
          dessert_menu,
          note
        ]
      );
    }

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "cannot save daily menu" });
  }
});

module.exports = router;
