const express = require("express");
const router = express.Router();
const pool = require("../db");
const multer = require("multer");
const path = require("path");
const { authMiddleware } = require("../middlewares/auth");
/* ================= helper: map apply_level -> classroom_name ================= */
function mapApplyLevelToClassroomName(applyLevel) {
  if (!applyLevel) return null;

  if (applyLevel === "ต่ำกว่า 3 ปี") {
    return "ห้องต่ำกว่า 3 ขวบ";
  }

  if (applyLevel === "อายุ 3 ปี") {
    return "ห้อง 3 ขวบ";
  }

  return null; // กรณโีไม่ตรงเงื่อนไข
}

/* ================= Multer (แก้ชื่อไฟล์) ================= */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../uploads/enrollments"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = Date.now() + "-" + Math.round(Math.random() * 1e9) + ext;
    cb(null, filename);
  }
});

const fileFilter = (req, file, cb) => {
  const allowMime = [
    "application/pdf",
    "image/png",
    "image/jpeg"
  ];

  if (allowMime.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("รองรับเฉพาะไฟล์ PDF / PNG / JPG เท่านั้น"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

/* ================= สมัครเรียน ================= */
router.post(
  "/",
  authMiddleware,
  upload.fields([
    { name: "child_birth_certificate", maxCount: 1 },
    { name: "child_house_reg", maxCount: 1 },
    { name: "father_idcard_file", maxCount: 1 },
    { name: "father_house_reg", maxCount: 1 },
    { name: "mother_idcard_file", maxCount: 1 },
    { name: "mother_house_reg", maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const payload = JSON.parse(req.body.payload || "{}");

      const files = {};
if (req.files) {
  Object.keys(req.files).forEach(key => {
    const f = req.files[key][0];
    files[key] = {
      path: "/uploads/enrollments/" + f.filename,
      original: f.originalname,
      mimetype: f.mimetype
    };
  });
}


      await pool.query(
        `
        INSERT INTO enrollments
          (status, extra_json, files_json, created_by, created_at)
        VALUES
          ('pending', ?, ?, ?, NOW())
        `,
        [
          JSON.stringify(payload),
          JSON.stringify(files),
          req.user.user_id
        ]
      );

      res.json({ ok: true });
    } catch (err) {
      console.error("enroll error:", err);
      res.status(500).json({ error: err.message });
    }
  }
);

/* ================= ผู้ปกครองดูของตัวเอง ================= */
router.get("/my", authMiddleware, async (req, res) => {
  const [rows] = await pool.query(
    `
    SELECT *
    FROM enrollments
    WHERE created_by = ?
    ORDER BY enrollment_id DESC
    LIMIT 1
    `,
    [req.user.user_id]
  );

  res.json(rows);
});

/* ================= ADMIN ดูทั้งหมด ================= */
router.get("/", authMiddleware, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "forbidden" });
  }

  const [rows] = await pool.query(`
    SELECT
      enrollment_id,
      status,
      created_at,
      extra_json,
      files_json
    FROM enrollments
    ORDER BY created_at DESC
  `);

  res.json(rows);
});

/* ================= ADMIN ดูรายละเอียด ================= */
router.get("/:id", authMiddleware, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "forbidden" });
  }

  const [rows] = await pool.query(
    `
    SELECT *
    FROM enrollments
    WHERE enrollment_id = ?
    `,
    [req.params.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: "not found" });
  }

  res.json(rows[0]);
});

router.put("/:id/approve", authMiddleware, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "forbidden" });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    /* ===== 1. load enrollment ===== */
    const [[enrollment]] = await conn.query(
      "SELECT * FROM enrollments WHERE enrollment_id = ?",
      [req.params.id]
    );
    if (!enrollment) throw new Error("Enrollment not found");

    
    const data =
      typeof enrollment.extra_json === "string"
        ? JSON.parse(enrollment.extra_json)
        : enrollment.extra_json;
const religion = data.religion ?? null;
const ethnicity = data.ethnicity ?? null;
const nationality = data.nationality ?? null;
       // รวมสิทธิ์เบิกจ่าย (คุณจะเก็บแบบนี้ หรือแยก 2 ช่องก็ได้)
const reimbursment =
  data.reimbursement_study || data.reimbursement_medical || null;

// การรับประทานอาหาร
const eat =
  data.eat_self || data.can_eat_self || data.eat || null;

// ความต้องการพิเศษ
const needs =
  data.needs_self || data.can_express_need || null;


const files =
  typeof enrollment.files_json === "string"
    ? JSON.parse(enrollment.files_json || "{}")
    : enrollment.files_json || {};

    /* ===== 2. หา classroom ===== */
    const classroomName = mapApplyLevelToClassroomName(data.apply_level);
    if (!classroomName) {
      throw new Error(`ไม่พบห้องเรียนในระบบ: ${data.apply_level}`);
    }

    const [[classroom]] = await conn.query(
      "SELECT classroom_id FROM classrooms WHERE classroom_name = ?",
      [classroomName]
    );
    if (!classroom) {
      throw new Error(`ไม่พบห้องเรียนใน DB: ${classroomName}`);
    }

    /* ===== 3. INSERT children ===== */
    const [childRes] = await conn.query(
  `
  INSERT INTO children
  (
    enrollment_id,
    classroom_id,
    prefix,
    first_name,
    last_name,
    nickname,
    citizen_id,
    birth_date,
    apply_level,
    ethnicity,
    nationality,
    religion,
    blood,
    vaccine,
    treatment,
    reimbursment,
    eat,
    needs,
    oral_health,
    birth_weight,
    birth_height,
    enter_study
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `,
  [
    enrollment.enrollment_id,
    classroom.classroom_id,
    data.student_prefix ?? null,
    data.student_firstname ?? null,
    data.student_lastname ?? null,
    data.student_nickname ?? null,
    data.student_idcard ?? null,
    data.birth_date ?? null,
    data.apply_level ?? null,
    ethnicity,
    nationality,
    religion,
    data.blood_group ?? null,
    data.vaccine ?? null,
    data.congenital_disease ?? null,
    reimbursment,
    eat,
    needs,
    data.oral_health ?? null,
    data.birth_weight ?? null,
    data.birth_height ?? null
  ]
);

    const childId = childRes.insertId;

    /* ===== INSERT uploads (เอกสารแนบ) ===== */
for (const [key, file] of Object.entries(files)) {
  if (!file || !file.path) continue;

  await conn.query(
    `
    INSERT INTO uploads
      (file_name, file_path, child_id, created_at)
    VALUES (?, ?, ?, NOW())
    `,
    [
      file.original || key, // ชื่อไฟล์เดิม
      file.path,            // /uploads/enrollments/xxx.pdf
      childId
    ]
  );
}


    /* ===== 4. INSERT parents (แม่) ===== */
   const [motherRes] = await conn.query(
  `
  INSERT INTO parents
  (prefix, first_name, last_name, phone, job, salary, religion, ethnicity, nationality)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  [
    data.mother_prefix ?? null,
    data.mother_firstname ?? null,
    data.mother_lastname ?? null,
    data.mother_phone ?? null,
    data.mother_job ?? null,
    data.mother_income ?? null,
    data.mother_religion ?? data.religion ?? null,
    data.mother_ethnicity ?? data.ethnicity ?? null,
    data.mother_nationality ?? data.nationality ?? null
  ]
);


    /* ===== 5. relation แม่ ===== */
    await conn.query(
      `
      INSERT INTO relation
      (child_id, parent_id, relationship, is_primary)
      VALUES (?, ?, 'มารดา', 1)
      `,
      [childId, motherRes.insertId]
    );

    /* ===== 6. INSERT parents (พ่อ) ===== */
    const [fatherRes] = await conn.query(
  `
  INSERT INTO parents
  (prefix, first_name, last_name, phone, job, salary, religion, ethnicity, nationality)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  [
    data.father_prefix ?? null,
    data.father_firstname ?? null,
    data.father_lastname ?? null,
    data.father_phone ?? null,
    data.father_job ?? null,
    data.father_income ?? null
  ]
);

    /* ===== 7. relation พ่อ ===== */
    await conn.query(
      `
      INSERT INTO relation
      (child_id, parent_id, relationship, is_primary)
      VALUES (?, ?, 'บิดา', 0)
      `,
      [childId, fatherRes.insertId]
    );

    /* ===== 8. ที่อยู่เด็ก ===== */
    await conn.query(
      `
      INSERT INTO addresses
      (child_id, address_type, house_no, village, subdistrict, district, province)
      VALUES (?, 'ที่อยู่ปัจจุบัน', ?, ?, ?, ?, ?)
      `,
      [
        childId,
        data.curr_house_no,
        data.curr_moo,
        data.curr_tambon,
        data.curr_amphur,
        data.curr_province
      ]
    );

    /* ===== 9. update enrollment ===== */
    await conn.query(
      "UPDATE enrollments SET status='approved' WHERE enrollment_id=?",
      [req.params.id]
    );

    await conn.commit();
    res.json({ ok: true, child_id: childId });

  } catch (err) {
    await conn.rollback();
    console.error("approve error:", err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// ADMIN แก้ไข enrollment
router.put("/:id", authMiddleware, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "forbidden" });
  }

  const { extra_json } = req.body;

  await pool.query(
    `
    UPDATE enrollments
    SET extra_json = ?
    WHERE enrollment_id = ? AND status = 'pending'
    `,
    [JSON.stringify(extra_json), req.params.id]
  );

  res.json({ ok: true });
});
// ADMIN ไม่อนุมัติ (reject enrollment)
router.put("/:id/reject", authMiddleware, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "forbidden" });
  }

  const { note } = req.body || {};

  const [result] = await pool.query(
    `
    UPDATE enrollments
    SET status = 'rejected',
        note = ?
    WHERE enrollment_id = ?
      AND status = 'pending'
    `,
    [note || null, req.params.id]
  );

  if (result.affectedRows === 0) {
    return res.status(400).json({
      error: "ไม่สามารถไม่อนุมัติรายการนี้ได้ (อาจไม่ใช่ pending)"
    });
  }

  res.json({ ok: true });
});


module.exports = router;
