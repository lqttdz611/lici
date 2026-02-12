const DEFAULT_PRIZES = [5000, 10000, 20000, 30000, 50000];
const SESSION_KEY = "lixi_tet_2025_used";
const PRIZES_KEY = "lixi_tet_2025_prizes";
const REVEAL_THRESHOLD = 0.45; // 55% scratched = auto reveal

let prizes = JSON.parse(localStorage.getItem(PRIZES_KEY)) || [
  ...DEFAULT_PRIZES,
];
let isScratching = false;
let isRevealed = false;
let scratchedPercent = 0;
let selectedPrize = null;
let canvas, ctx, rect;
let lastX, lastY;

// ============================================
// PRIZE LOGIC
// ============================================
function getRandomPrize() {
  return prizes[Math.floor(Math.random() * prizes.length)];
}

function formatMoney(n) {
  return n.toLocaleString("vi-VN");
}

function getPrizeEmoji(amount) {
  if (amount >= 50000) return "🎊";
  if (amount >= 30000) return "🎉";
  return "🧧";
}

// ============================================
// SESSION CHECK
// ============================================
function hasUsed() {
  return sessionStorage.getItem(SESSION_KEY) === "true";
}

function markUsed(prize) {
  sessionStorage.setItem(SESSION_KEY, "true");
  sessionStorage.setItem(SESSION_KEY + "_prize", prize);
}

// ============================================
// CANVAS SCRATCH
// ============================================
function initCanvas() {
  canvas = document.getElementById("scratch");
  const prizeReveal = document.getElementById("prizeReveal");

  const w = prizeReveal.offsetWidth;
  const h = prizeReveal.offsetHeight;

  canvas.width = w;
  canvas.height = h;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";

  ctx = canvas.getContext("2d");

  // Draw red/gold foil cover
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#C0392B");
  grad.addColorStop(0.3, "#E74C3C");
  grad.addColorStop(0.6, "#C0392B");
  grad.addColorStop(1, "#96281B");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gold border pattern
  ctx.strokeStyle = "rgba(241,196,15,0.4)";
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 20, h);
    ctx.stroke();
  }

  // Text overlay
  ctx.fillStyle = "rgba(241,196,15,0.5)";
  ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🧧 CÀO ĐỂ XEM 🧧", w / 2, h / 2 - 12);
  ctx.fillText("May mắn chờ bạn!", w / 2, h / 2 + 12);

  ctx.globalCompositeOperation = "destination-out";

  rect = canvas.getBoundingClientRect();
}

function getPos(e) {
  rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  if (e.touches) {
    return {
      x: (e.touches[0].clientX - rect.left) * scaleX,
      y: (e.touches[0].clientY - rect.top) * scaleY,
    };
  }
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

function scratch(x, y) {
  ctx.globalAlpha = 0.35; // Mỗi lần cào chỉ xóa 35%, cần cào 3-4 lần
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  if (lastX !== undefined) {
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  lastX = x;
  lastY = y;
  updateProgress();
}

function updateProgress() {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  let cleared = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    // Đếm cả pixels gần như trong suốt (alpha < 128)
    if (pixels[i] < 128) cleared++;
  }
  const total = pixels.length / 4;
  scratchedPercent = cleared / total;

  const pct = Math.min(100, Math.round(scratchedPercent * 100));
  document.getElementById("progressFill").style.width = pct + "%";
  document.getElementById("progressPct").textContent = pct + "%";

  if (scratchedPercent >= REVEAL_THRESHOLD && !isRevealed) {
    revealPrize();
  }
}

function revealPrize() {
  isRevealed = true;

  // Clear entire canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.style.pointerEvents = "none";

  document.getElementById("progressFill").style.width = "100%";
  document.getElementById("progressPct").textContent = "100%";

  // Show result after short delay
  setTimeout(() => {
    showResult();
    markUsed(selectedPrize);
    launchConfetti();
  }, 500);
}

// ============================================
// RESULT DISPLAY
// ============================================
function showResult() {
  document.getElementById("resultAmount").textContent =
    formatMoney(selectedPrize);
  document.getElementById("resultEmoji").textContent =
    getPrizeEmoji(selectedPrize);
  document.getElementById("resultOverlay").classList.add("show");
}

function closeResult() {
  document.getElementById("resultOverlay").classList.remove("show");
}

// ============================================
// CONFETTI
// ============================================
function launchConfetti() {
  const colors = [
    "#F1C40F",
    "#C0392B",
    "#E74C3C",
    "#FAD7A0",
    "#FF69B4",
    "#fff",
  ];
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;

  for (let i = 0; i < 60; i++) {
    setTimeout(() => {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      el.style.cssText = `
        left: ${cx + (Math.random() - 0.5) * 300}px;
        top: ${cy - 100}px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        width: ${6 + Math.random() * 8}px;
        height: ${6 + Math.random() * 8}px;
        border-radius: ${Math.random() > 0.5 ? "50%" : "2px"};
        animation-duration: ${1.5 + Math.random() * 1.5}s;
        animation-delay: ${Math.random() * 0.5}s;
      `;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3000);
    }, i * 30);
  }
}

// ============================================
// FLOATING DECORATIONS
// ============================================
function createDecorations() {
  const petals = ["🌸", "🌺", "🌼", "✨", "⭐", "🎋", "🏇", "🐴", "🐎"];
  const count = 8;

  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "petal";
    el.textContent = petals[Math.floor(Math.random() * petals.length)];
    el.style.cssText = `
      left: ${Math.random() * 100}%;
      animation-duration: ${5 + Math.random() * 8}s;
      animation-delay: ${Math.random() * 8}s;
      font-size: ${20 + Math.random() * 20}px;
    `;
    document.querySelector(".bg").appendChild(el);
  }

  const lanternEmojis = ["🏮", "🧧"];
  for (let i = 0; i < 4; i++) {
    const el = document.createElement("div");
    el.className = "lantern";
    el.textContent = lanternEmojis[i % 2];
    el.style.cssText = `
      left: ${10 + i * 25}%;
      top: ${5 + Math.random() * 15}%;
      animation-duration: ${3 + Math.random() * 2}s;
      animation-delay: ${Math.random() * 2}s;
      font-size: ${32 + Math.random() * 20}px;
    `;
    document.querySelector(".bg").appendChild(el);
  }
}

// ============================================
// ADMIN PANEL
// ============================================
function toggleAdmin() {
  document.getElementById("adminPanel").classList.toggle("show");
  updateAdminUI();
}

function updateAdminUI() {
  const list = document.getElementById("prizesList");
  list.innerHTML = "";
  prizes.forEach((p, i) => {
    const tag = document.createElement("div");
    tag.className = "prize-tag";
    tag.innerHTML = `${formatMoney(p)}đ <button onclick="removePrize(${i})" title="Xóa">×</button>`;
    list.appendChild(tag);
  });

  const used = hasUsed();
  const prize = sessionStorage.getItem(SESSION_KEY + "_prize");
  document.getElementById("adminStats").textContent = used
    ? `Phiên hiện tại: Đã cào (${prize ? formatMoney(parseInt(prize)) + "đ" : ""})`
    : "Phiên hiện tại: Chưa cào";
}

function addPrize() {
  const input = document.getElementById("newPrizeInput");
  const val = parseInt(input.value);
  if (!val || val < 1000) {
    input.style.borderColor = "#E74C3C";
    setTimeout(() => (input.style.borderColor = ""), 1000);
    return;
  }
  if (!prizes.includes(val)) {
    prizes.push(val);
    prizes.sort((a, b) => a - b);
    localStorage.setItem(PRIZES_KEY, JSON.stringify(prizes));
    updateAdminUI();
  }
  input.value = "";
}

function removePrize(idx) {
  if (prizes.length <= 1) return;
  prizes.splice(idx, 1);
  localStorage.setItem(PRIZES_KEY, JSON.stringify(prizes));
  updateAdminUI();
}

function resetSession() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY + "_prize");
  updateAdminUI();
  location.reload();
}

// Input enter key
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("newPrizeInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") addPrize();
  });
});

// ============================================
// INIT
// ============================================
function init() {
  createDecorations();

  // Check if already used this session
  if (hasUsed()) {
    document.getElementById("scratchCardContainer").style.display = "none";
    document.getElementById("usedBanner").classList.add("show");
    document.getElementById("infoText").textContent =
      "🔒 Mỗi lượt truy cập chỉ được cào một lần";
    return;
  }

  // Pick prize
  selectedPrize = getRandomPrize();
  document.getElementById("prizeAmount").textContent =
    formatMoney(selectedPrize);

  // Init canvas after DOM ready
  setTimeout(() => {
    initCanvas();
    setupEvents();
  }, 100);
}

function setupEvents() {
  // Touch events
  canvas.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      isScratching = true;
      const pos = getPos(e);
      lastX = undefined;
      lastY = undefined;
      scratch(pos.x, pos.y);
    },
    { passive: false },
  );

  canvas.addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
      if (!isScratching || isRevealed) return;
      const pos = getPos(e);
      scratch(pos.x, pos.y);
    },
    { passive: false },
  );

  canvas.addEventListener("touchend", () => {
    isScratching = false;
    lastX = undefined;
    lastY = undefined;
  });

  // Mouse events
  canvas.addEventListener("mousedown", (e) => {
    isScratching = true;
    lastX = undefined;
    lastY = undefined;
    const pos = getPos(e);
    scratch(pos.x, pos.y);
  });

  canvas.addEventListener("mousemove", (e) => {
    if (!isScratching || isRevealed) return;
    const pos = getPos(e);
    scratch(pos.x, pos.y);
  });

  canvas.addEventListener("mouseup", () => {
    isScratching = false;
    lastX = undefined;
    lastY = undefined;
  });

  canvas.addEventListener("mouseleave", () => {
    isScratching = false;
  });
}

// Handle window resize
window.addEventListener("resize", () => {
  if (!isRevealed) {
    setTimeout(initCanvas, 100);
  }
});

init();
