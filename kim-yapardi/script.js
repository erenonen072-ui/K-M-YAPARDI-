
const snow = document.getElementById("snow");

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

document.getElementById("createButton").addEventListener("click", () => {
  alert("🎄 Harika! Test oluşturma ekranı çok yakında!");
});
