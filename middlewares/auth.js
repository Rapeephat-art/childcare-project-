const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "secret123";

/* ===== ตรวจ token ===== */
function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ")
    ? header.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ error: "No token" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);

    req.user = {
      user_id: payload.user_id,
      role: payload.role,
      center_id: payload.center_id || null,
      teacher_id: payload.teacher_id || null,
      parent_id: payload.parent_id || null,
    };

    next();
  } catch (err) {
    console.error("Invalid token", err.message);
    return res.status(401).json({ error: "Invalid token" });
  }
}

/* ===== ตรวจสิทธิ์ตาม role ===== */
function permit(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "unauthorized" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "forbidden" });
    }

    next();
  };
}

module.exports = {
  authMiddleware,
  permit, // ✅ สำคัญมาก
};
