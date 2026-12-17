
const { neon } = require("@neondatabase/serverless");
const crypto = require("crypto");

const sql = neon(process.env.DATABASE_URL);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Bu yöntem desteklenmiyor." });
  }

  try {
    const id = req.query.id;
    const ownerToken = req.headers["x-owner-token"];

    if (!id || typeof ownerToken !== "string") {
      return res.status(401).json({ error: "Sahiplik doğrulanamadı." });
    }

    const rows = await sql`
      SELECT owner_token_hash
      FROM quizzes
      WHERE id = ${id}
      LIMIT 1
    `;

    if (!rows.length) {
      return res.status(404).json({ error: "Test bulunamadı." });
    }

    const suppliedHash = crypto.createHash("sha256")
      .update(ownerToken)
      .digest();

    const storedHash = Buffer.from(rows[0].owner_token_hash, "hex");

    if (storedHash.length !== suppliedHash.length ||
        !crypto.timingSafeEqual(storedHash, suppliedHash)) {
      return res.status(403).json({ error: "Bu testin sonuçlarını görme yetkin yok." });
    }

    const submissions = await sql`
      SELECT participant_name, score, created_at
      FROM submissions
      WHERE quiz_id = ${id}
      ORDER BY created_at DESC
    `;

    return res.status(200).json({ submissions });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Sonuçlar yüklenemedi." });
  }
};
