
const { neon } = require("@neondatabase/serverless");
const crypto = require("crypto");

const sql = neon(process.env.DATABASE_URL);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Bu işlem desteklenmiyor." });
  }

  try {
    const { creatorName, title, questions, correctAnswers } = req.body || {};

    if (
      typeof creatorName !== "string" ||
      typeof title !== "string" ||
      !creatorName.trim() ||
      !title.trim() ||
      !Array.isArray(questions) ||
      questions.length !== 10 ||
      !Array.isArray(correctAnswers) ||
      correctAnswers.length !== 10
    ) {
      return res.status(400).json({ error: "Test bilgileri geçersiz." });
    }

    for (const question of questions) {
      if (
        !question ||
        typeof question.question !== "string" ||
        !question.question.trim() ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some(
          option => typeof option !== "string" || !option.trim()
        )
      ) {
        return res.status(400).json({ error: "Her soru 4 seçenek içermeli." });
      }
    }

    if (
      correctAnswers.some(
        answer => !Number.isInteger(answer) || answer < 0 || answer > 3
      )
    ) {
      return res.status(400).json({ error: "Doğru cevaplar geçersiz." });
    }

    const ownerToken = crypto.randomBytes(32).toString("hex");
    const ownerTokenHash = crypto
      .createHash("sha256")
      .update(ownerToken)
      .digest("hex");

    const rows = await sql`
      INSERT INTO quizzes
        (creator_name, title, questions, answer_key, owner_token_hash)
      VALUES
        (
          ${creatorName.trim().slice(0, 60)},
          ${title.trim().slice(0, 100)},
          ${JSON.stringify(questions)}::jsonb,
          ${JSON.stringify(correctAnswers)}::jsonb,
          ${ownerTokenHash}
        )
      RETURNING id
    `;

    return res.status(201).json({
      id: rows[0].id,
      ownerToken
    });
  } catch (error) {
    console.error("Test oluşturma hatası:", error);
    return res.status(500).json({ error: "Test oluşturulamadı." });
  }
};
