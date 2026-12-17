
const { neon } = require("@neondatabase/serverless");
const sql = neon(process.env.DATABASE_URL);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Bu işlem desteklenmiyor." });
  }

  try {
    const { quizId, participantName, answers } = req.body || {};

    if (
      typeof quizId !== "string" ||
      typeof participantName !== "string" ||
      !participantName.trim() ||
      participantName.trim().length > 60 ||
      !Array.isArray(answers) ||
      answers.length !== 10 ||
      answers.some(
        answer => !Number.isInteger(answer) || answer < 0 || answer > 3
      )
    ) {
      return res.status(400).json({ error: "Cevap bilgileri geçersiz." });
    }

    const quizzes = await sql`
      SELECT answer_key
      FROM quizzes
      WHERE id = ${quizId}::uuid
      LIMIT 1
    `;

    if (!quizzes.length) {
      return res.status(404).json({ error: "Test bulunamadı." });
    }

    const correctAnswers = quizzes[0].answer_key;
    const score = answers.reduce(
      (total, answer, index) =>
        total + (answer === correctAnswers[index] ? 1 : 0),
      0
    );

    await sql`
      INSERT INTO submissions
        (quiz_id, participant_name, answers, score)
      VALUES
        (
          ${quizId}::uuid,
          ${participantName.trim()},
          ${JSON.stringify(answers)}::jsonb,
          ${score}
        )
    `;

    return res.status(201).json({
      message: "Cevapların kaydedildi!",
      score
    });
  } catch (error) {
    console.error("Cevap kaydetme hatası:", error);
    return res.status(500).json({ error: "Cevaplar kaydedilemedi." });
  }
};
