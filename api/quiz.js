
const { neon } = require("@neondatabase/serverless");
const sql = neon(process.env.DATABASE_URL);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Bu yöntem desteklenmiyor." });
  }

  try {
    const id = req.query.id;
    if (!id) return res.status(400).json({ error: "Test kimliği gerekli." });

    const rows = await sql`
      SELECT id, creator_name, title, questions
      FROM quizzes
      WHERE id = ${id}
      LIMIT 1
    `;

    if (!rows.length) {
      return res.status(404).json({ error: "Bu test bulunamadı." });
    }

    return res.status(200).json(rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Test yüklenemedi." });
  }
};
