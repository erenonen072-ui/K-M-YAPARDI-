
const { neon } = require("@neondatabase/serverless");
const crypto = require("crypto");

const sql = neon(process.env.DATABASE_URL);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Bu işlem desteklenmiyor." });
  }

  try {
    const id = req.query.id;
    const token = req.headers["x-owner-token"];

    if (typeof id !== "string" || typeof token !== "string") {
      return res.status(401).json({ error: "Yetki gerekli." });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const quizzes = await sql`
      SELECT id, title, creator_name, questions, answer_key,
             owner_token_hash
      FROM quizzes
      WHERE id = ${id}::uuid
      LIMIT 1
    `;

    if (!quizzes.length) {
      return res.status(404).json({ error: "Test bulunamadı." });
    }

    const savedHash = quizzes[0].owner_token_hash;

    const supplied = Buffer.from(tokenHash, "hex");
    const expected = Buffer.from(savedHash, "hex");

    if (
      supplied.length !== expected.length ||
      !crypto.timingSafeEqual(supplied, expected)
    ) {
      return res.status(403).json({ error: "Yetkin yok." });
    }

    const submissions = await sql`
      SELECT participant_name, answers, score, created_at
      FROM submissions
      WHERE quiz_id = ${id}::uuid
      ORDER BY score DESC, created_at ASC
    `;

    return res.status(200).json({
      title: quizzes[0].title,
      creatorName: quizzes[0].creator_name,
      questions: quizzes[0].questions,
      correctAnswers: quizzes[0].answer_key,
      submissions
    });
  } catch (error) {
    console.error("Sonuç getirme hatası:", error);
    return res.status(500).json({ error: "Sonuçlar yüklenemedi." });
  }
};
