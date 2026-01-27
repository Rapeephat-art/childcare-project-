import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "secret123";

export async function withAuth(req, res) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ")
    ? header.slice(7)
    : null;

  if (!token) {
    return { ok: false, res: res.status(401).json({ error: "No token" }) };
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);

    return {
      ok: true,
      user: {
        user_id: payload.user_id,
        role: payload.role,
        center_id: payload.center_id || null,
        teacher_id: payload.teacher_id || null,
        parent_id: payload.parent_id || null,
      },
    };
  } catch (err) {
    return { ok: false, res: res.status(401).json({ error: "Invalid token" }) };
  }
}
