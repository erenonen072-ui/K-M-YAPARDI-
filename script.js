
const $ = (id) => document.getElementById(id);

// Kar efekti
const snow = $("snow");
if (snow) {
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

// API yardımcı fonksiyonu
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Bir hata oluştu.");
  }

  return data;
}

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

// Sonuç butonunu oluştur
const resultsButton = document.createElement("button");
resultsButton.type = "button";
resultsButton.textContent = "🏆 Test sonuçlarımı gör";
resultsButton.className = "main-button";
resultsButton.style.marginTop = "15px";
resultsButton.classList.add("hidden");

$("shareBox").appendChild(resultsButton);

// Sonuç alanı
const resultsArea = document.createElement("div");
resultsArea.className = "question-card hidden";
resultsArea.style.marginTop = "20px";
$("shareBox").appendChild(resultsArea);

// Testi oluştur ve veritabanına kaydet
$("quizForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const creatorName = $("creatorName").value.trim();
  const quizTitle = $("quizTitle").value.trim();

  const questions = [];
  const correctAnswers = [];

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

    questions.push({ question, options });

    // API 0-3 arası cevap numarası bekliyor
    correctAnswers.push(Number(correct.value) - 1);
  }

  if (!creatorName || !quizTitle) {
    alert("Lütfen isim ve test başlığını doldur.");
    return;
  }

  const submitButton = $("quizForm").querySelector(
    'button[type="submit"]'
  );

  if (submitButton) submitButton.disabled = true;

  try {
    const result = await apiRequest("/api/create-quiz", {
      method: "POST",
      body: JSON.stringify({
        creatorName,
        title: quizTitle,
        questions,
        correctAnswers
      })
    });

    const shareUrl =
      location.origin + location.pathname + "#test=" + result.id;

    $("shareLink").value = shareUrl;
    $("shareBox").classList.remove("hidden");

    // Sahip anahtarını yalnızca bu tarayıcıda sakla.
    localStorage.setItem(
      "kimyapardi_owner_" + result.id,
      result.ownerToken
    );

    resultsButton.classList.remove("hidden");
    resultsArea.classList.add("hidden");

    $("copyMessage").textContent =
      "🎄 Testin oluşturuldu! Bağlantını arkadaşlarınla paylaş.";

    $("shareBox").scrollIntoView({ behavior: "smooth" });

  } catch (error) {
    alert("Test oluşturulamadı: " + error.message);
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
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

// Oluşturan kişinin sonuçlarını getir
resultsButton.addEventListener("click", async () => {
  const match = $("shareLink").value.match(/#test=([a-f0-9-]+)/i);

  if (!match) {
    alert("Test bağlantısı bulunamadı.");
    return;
  }

  const quizId = match[1];
  const ownerToken = localStorage.getItem(
    "kimyapardi_owner_" + quizId
  );

  if (!ownerToken) {
    alert("Bu tarayıcıda test sahibinin anahtarı bulunamadı.");
    return;
  }

  resultsButton.disabled = true;
  resultsButton.textContent = "Sonuçlar yükleniyor...";

  try {
    const data = await apiRequest(
      "/api/results?id=" + encodeURIComponent(quizId),
      {
        headers: {
          "x-owner-token": ownerToken
        }
      }
    );

    resultsArea.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "🏆 " + data.title + " - Sonuçlar";
    resultsArea.appendChild(heading);

    if (!data.submissions.length) {
      const empty = document.createElement("p");
      empty.textContent = "Henüz kimse testini çözmedi.";
      resultsArea.appendChild(empty);
    }

    data.submissions.forEach((person, index) => {
      const item = document.createElement("div");
      item.className = "question-card";

      const name = document.createElement("h3");
      name.textContent =
        `${index + 1}. ${person.participant_name} — ${person.score}/10`;

      item.appendChild(name);

      const date = document.createElement("p");
      date.textContent = new Date(person.created_at).toLocaleString("tr-TR");
      item.appendChild(date);

      data.questions.forEach((question, questionIndex) => {
        const answer = document.createElement("p");
        const selected = person.answers[questionIndex];
        const correct = data.correctAnswers[questionIndex];

        answer.textContent =
          `${questionIndex + 1}. ${question.question} | ` +
          `Verdiği cevap: ${question.options[selected]} | ` +
          `Doğru cevap: ${question.options[correct]}`;

        item.appendChild(answer);
      });

      resultsArea.appendChild(item);
    });

    resultsArea.classList.remove("hidden");
    resultsArea.scrollIntoView({ behavior: "smooth" });

  } catch (error) {
    alert("Sonuçlar alınamadı: " + error.message);
  } finally {
    resultsButton.disabled = false;
    resultsButton.textContent = "🏆 Test sonuçlarımı gör";
  }
});

// Paylaşılan testi yükle
async function loadSharedQuiz() {
  const match = location.hash.match(/#test=([a-f0-9-]+)/i);

  if (!match) return false;

  try {
    const quiz = await apiRequest(
      "/api/quiz?id=" + encodeURIComponent(match[1])
    );

    $("takeTitle").textContent = quiz.title;

    $("takeCreator").textContent =
      `${quiz.creator_name} seni kendi testine davet etti! 🎁`;

    const container = $("takeQuestions");
    container.innerHTML = "";

    quiz.questions.forEach((item, index) => {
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
        radio.value = String(optionIndex);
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

// Arkadaşın cevaplarını veritabanına kaydet
$("answerForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const participantName = $("participantName").value.trim();

  if (!participantName) {
    alert("Lütfen adını yaz.");
    return;
  }

  const match = location.hash.match(/#test=([a-f0-9-]+)/i);

  if (!match) {
    alert("Test bağlantısı geçersiz.");
    return;
  }

  const answers = [];

  for (let i = 0; i < 10; i++) {
    const selected = document.querySelector(
      `input[name="answer${i}"]:checked`
    );

    if (!selected) {
      alert(`${i + 1}. soruyu cevaplamalısın.`);
      return;
    }

    answers.push(Number(selected.value));
  }

  const submitButton = $("answerForm").querySelector(
    'button[type="submit"]'
  );

  if (submitButton) submitButton.disabled = true;

  try {
    const result = await apiRequest("/api/submit", {
      method: "POST",
      body: JSON.stringify({
        quizId: match[1],
        participantName,
        answers
      })
    });

    $("answerForm").classList.add("hidden");
    $("thanksBox").classList.remove("hidden");

    const scoreMessage = document.createElement("p");
    scoreMessage.textContent =
      `🎉 ${result.score}/10 doğru cevap yaptın!`;

    $("thanksBox").appendChild(scoreMessage);
    $("thanksBox").scrollIntoView({ behavior: "smooth" });

  } catch (error) {
    alert("Cevapların kaydedilemedi: " + error.message);
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});

// Sayfa açılırken bağlantıyı kontrol et
(async function init() {
  const loaded = await loadSharedQuiz();

  if (!loaded) {
    showScreen("homeScreen");
  }
})();
