
const $ = (id) => document.getElementById(id);

// Kar efekti
const snow = $("snow");

for (let i = 0; i < 65; i++) {
  const flake = document.createElement("div");
  flake.className = "snowflake";
  flake.textContent = Math.random() > 0.5 ? "❄" : "✦";
  flake.style.left = Math.random() * 100 + "%";
  flake.style.fontSize = (8 + Math.random() * 15) + "px";
  flake.style.animationDuration = (5 + Math.random() * 10) + "s";
  flake.style.animationDelay = (-Math.random() * 12) + "s";
  snow.appendChild(flake);
}

// Ekran değiştirme
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.add("hidden");
  });
  $(screenId).classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("createButton").addEventListener("click", () => {
  showScreen("createScreen");
});

$("backHome").addEventListener("click", () => {
  showScreen("homeScreen");
});

$("homeButton").addEventListener("click", (event) => {
  event.preventDefault();
  history.replaceState(null, "", location.pathname);
  showScreen("homeScreen");
});

$("errorHome").addEventListener("click", () => {
  history.replaceState(null, "", location.pathname);
  showScreen("homeScreen");
});

// 10 soru alanını oluştur
const questionsContainer = $("questions");

for (let i = 1; i <= 10; i++) {
  const card = document.createElement("div");
  card.className = "question-card";

  card.innerHTML = `
    <div class="question-heading">❄️ SORU ${i} / 10</div>

    <div class="field">
      <label for="question${i}">Sorun</label>
      <input id="question${i}" name="question${i}"
        placeholder="Örn. En sevdiğim yemek nedir?"
        maxlength="180" required>
    </div>

    ${[1, 2, 3, 4].map(n => `
      <div class="option-input">
        <label for="q${i}option${n}">Seçenek ${n}</label>
        <input id="q${i}option${n}" name="q${i}option${n}"
          placeholder="Cevap ${n}" maxlength="100" required>
      </div>
    `).join("")}

    <div class="correct-title">⭐ Doğru cevap hangisi?</div>
    <div class="correct-options">
      ${[1, 2, 3, 4].map(n => `
        <label>
          <input type="radio" name="correct${i}"
            value="${n}" ${n === 1 ? "required" : ""}>
          ${n}. seçenek
        </label>
      `).join("")}
    </div>
  `;

  questionsContainer.appendChild(card);
}

// Türkçe karakterleri destekleyen bağlantı kodlama
function encodeQuiz(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let binary = "";

  bytes.forEach(byte => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function decodeQuiz(encoded) {
  const base64 = encoded
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));

  return JSON.parse(new TextDecoder().decode(bytes));
}

// Testi oluştur ve paylaşım bağlantısını hazırla
$("quizForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const creatorName = $("creatorName").value.trim();
  const quizTitle = $("quizTitle").value.trim();

  const questions = [];

  for (let i = 1; i <= 10; i++) {
    const question = $(`question${i}`).value.trim();
    const options = [];

    for (let n = 1; n <= 4; n++) {
      options.push($(`q${i}option${n}`).value.trim());
    }

    const correct = document.querySelector(
      `input[name="correct${i}"]:checked`
    );

    if (!question || options.some(option => !option) || !correct) {
      alert(`${i}. sorunun bütün alanlarını doldur ve doğru cevabı seç.`);
      return;
    }

    questions.push({
      question,
      options
    });
  }

  const quiz = {
    creatorName,
    quizTitle,
    questions
  };

  const encoded = encodeQuiz(quiz);
  const shareUrl = location.origin +
    location.pathname + "#test=" + encoded;

  $("shareLink").value = shareUrl;
  $("shareBox").classList.remove("hidden");

  // Hazırlayan kişinin cevap anahtarı yalnızca kendi tarayıcısında saklanır.
  const answerKey = [];

  for (let i = 1; i <= 10; i++) {
    answerKey.push(
      document.querySelector(`input[name="correct${i}"]:checked`).value
    );
  }

  try {
    localStorage.setItem(
      "kimyapardi_answer_key_" + encoded.slice(0, 30),
      JSON.stringify(answerKey)
    );
  } catch (error) {
    console.warn("Cevap anahtarı bu tarayıcıda saklanamadı.");
  }

  $("copyMessage").textContent = "Bağlantın hazır! 🎄";
  $("shareBox").scrollIntoView({ behavior: "smooth" });
});

// Bağlantıyı kopyala
$("copyButton").addEventListener("click", async () => {
  const link = $("shareLink").value;

  try {
    await navigator.clipboard.writeText(link);
    $("copyMessage").textContent = "✅ Bağlantı kopyalandı!";
  } catch {
    $("shareLink").select();
    $("copyMessage").textContent =
      "Bağlantıyı seçip Ctrl+C ile kopyalayabilirsin.";
  }
});

// Paylaşılan testi göster
function loadSharedQuiz() {
  const match = location.hash.match(/#test=(.+)/);

  if (!match) return false;

  try {
    const quiz = decodeQuiz(match[1]);

    if (
      !quiz.creatorName ||
      !quiz.quizTitle ||
      !Array.isArray(quiz.questions) ||
      quiz.questions.length !== 10
    ) {
      throw new Error("Geçersiz test");
    }

    $("takeTitle").textContent = quiz.quizTitle;
    $("takeCreator").textContent =
      `${quiz.creatorName} seni kendi testine davet etti! 🎁`;

    const container = $("takeQuestions");
    container.innerHTML = "";

    quiz.questions.forEach((item, index) => {
      if (
        typeof item.question !== "string" ||
        !Array.isArray(item.options) ||
        item.options.length !== 4
      ) {
        throw new Error("Geçersiz soru");
      }

      const card = document.createElement("div");
      card.className = "question-card";

      const heading = document.createElement("div");
      heading.className = "question-heading";
      heading.textContent = `❄️ SORU ${index + 1} / 10`;

      const question = document.createElement("p");
      question.textContent = item.question;
      question.style.marginBottom = "15px";

      card.append(heading, question);

      item.options.forEach((option, optionIndex) => {
        const label = document.createElement("label");
        label.className = "answer-option";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = `answer${index}`;
        radio.value = String(optionIndex + 1);
        radio.required = optionIndex === 0;

        const text = document.createElement("span");
        text.textContent = option;

        label.append(radio, text);
        card.appendChild(label);
      });

      container.appendChild(card);
    });

    $("answerForm").classList.remove("hidden");
    $("thanksBox").classList.add("hidden");
    showScreen("takeScreen");

    return true;

  } catch (error) {
    console.error(error);
    showScreen("errorScreen");
    return true;
  }
}

// Arkadaşın cevaplarını tamamlar
$("answerForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const participantName = $("participantName").value.trim();

  if (!participantName) {
    alert("Lütfen adını yaz.");
    return;
  }

  $("answerForm").classList.add("hidden");
  $("thanksBox").classList.remove("hidden");
  $("thanksBox").scrollIntoView({ behavior: "smooth" });
});

// Sayfa açılırken bağlantı kontrolü
if (!loadSharedQuiz()) {
  showScreen("homeScreen");
}
