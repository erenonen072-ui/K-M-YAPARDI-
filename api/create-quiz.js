
const { neon } = require("@neondatabase/serverless");
const crypto = require("crypto");

const sql = neon(process.env.DATABASE_URL);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Bu yöntem desteklenmiyor." });
  }

  try {
    const { creatorName, title, questions, answerKey } = req.body || {};

    if (!creatorName?.trim() || !title?.trim()) {
      return res.status(400).json({ error: "Ad ve test başlığı gerekli." });
    }

    if (!Array.isArray(questions) || questions.length !== 10 ||
        !Array.isArray(answerKey) || answerKey.length !== 10) {
      return res.status(400).json({ error: "Tam 10 soru gerekli." });
    }

    for (let i = 0; i < 10; i++) {
      const q = questions[i];
      if (!q || typeof q.question !== "string" ||
          !q.question.trim() || !Array.isArray(q.options) ||
          q.options.length !== 4 ||
          q.options.some(o => typeof o !== "string" || !o.trim()) ||
          !Number.isInteger(answerKey[i]) ||
          answerKey[i] < 0 || answerKey[i] > 3) {
        return res.status(400).json({ error: `${i + 1}. soru hatalı.` });
      }
    }

    const ownerToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(ownerToken).digest("hex");

    const rows = await sql`
      INSERT INTO quizzes
        (creator_name, title, questions, answer_key, owner_token_hash)
      VALUES
        (${creatorName.trim()}, ${title.trim()}, ${JSON.stringify(questions)}::jsonb,
         ${JSON.stringify(answerKey)}::jsonb, ${tokenHash})
      RETURNING id
    `;

    return res.status(201).json({
      id: rows[0].id,
      ownerToken
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Test kaydedilemedi." });
  }
};
