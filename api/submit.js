
const { neon } = require("@neondatabase/serverless");
const sql = neon(process.env.DATABASE_URL);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Bu yöntem desteklenmiyor." });
  }

  try {
    const { quizId, participantName, answers } = req.body || {};

    if (!quizId || !participantName?.trim()) {
      return res.status(400).json({ error: "Test ve isim gerekli." });
    }

    if (!Array.isArray(answers) || answers.length !== 10 ||
        answers.some(a => !Number.isInteger(a) || a < 0 || a > 3)) {
      return res.status(400).json({ error: "Cevaplar hatalı." });
    }

    const rows = await sql`
      SELECT answer_key
      FROM quizzes
      WHERE id = ${quizId}
      LIMIT 1
    `;

    if (!rows.length) {
      return res.status(404).json({ error: "Test bulunamadı." });
    }

    const answerKey = rows[0].answer_key;
    const score = answers.reduce(
      (total, answer, index) => total + (answer === answerKey[index] ? 1 : 0),
      0
    );

    await sql`
      INSERT INTO submissions
        (quiz_id, participant_name, answers, score)
      VALUES
        (${quizId}, ${participantName.trim()}, ${JSON.stringify(answers)}::jsonb, ${score})
    `;

    return res.status(201).json({ success: true, score });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Cevaplar kaydedilemedi." });
  }
};
