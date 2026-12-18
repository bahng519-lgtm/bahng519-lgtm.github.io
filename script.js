/* =========================================================
   방성진 홈페이지 스크립트
   1. 화면 테마(밝게/어둡게)
   2. 모바일 메뉴, 현재 섹션 표시
   3. 픽셀 강아지 (canvas 애니메이션)
   4. 프로젝트 분야 고르기
   5. 방명록 (localStorage 저장)
   6. 이메일 복사, 알림 토스트
   ========================================================= */

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* localStorage 는 막혀 있는 환경도 있어서 try/catch 로 감쌉니다 */
const store = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* 저장이 안 되면 이번 방문에서만 유지 */
    }
  },
};

/* ---------- 알림 토스트 ---------- */
const toastEl = document.getElementById("toast");
let toastTimer;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 1800);
}

/* =========================================================
   1. 화면 테마
   ========================================================= */
const themeBtn = document.querySelector(".theme-toggle");

function applyTheme(theme) {
  root.setAttribute("data-theme", theme);
  themeBtn.setAttribute(
    "aria-label",
    theme === "dark" ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기"
  );
  pet.readColors();
}

themeBtn.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(next);
  store.set("theme", next);
});

/* =========================================================
   2. 모바일 메뉴, 현재 섹션 표시
   ========================================================= */
const navToggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");

navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.querySelector(".sr-only").textContent = open ? "메뉴 닫기" : "메뉴 열기";
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

/* 화면에 보이는 섹션의 메뉴에 밑줄 */
const navLinks = [...nav.querySelectorAll("a")];
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        link.classList.toggle("is-current", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("main section[id]").forEach((section) => observer.observe(section));

/* =========================================================
   3. 픽셀 강아지
   글자 하나가 픽셀 한 칸입니다.
   o 테두리, f 털, s 그림자, e 눈, n 코, p 혀
   ========================================================= */
const DOG_BODY = [
  "..........oooo....",
  ".........offffo...",
  ".....o..offffffo..",
  "....ofo.osffeffoo.",
  "....ofo.osfffffffn",
  "....offooosffffpo.",
  "....offffffssfffo.",
  "...offffffffffffo.",
  "...offffffffffso..",
  "...osffffffffsso..",
  "...ossssssssssso..",
];
const DOG_LEGS = [
  ["....oo.oo...oo.oo.", "....oo.oo...oo.oo."], // 걸음 1
  [".....oo.oo..oo.oo.", ".....oo.oo..oo.oo."], // 걸음 2
];
const HEART = [
  ".pp.pp.",
  "ppppppp",
  "ppppppp",
  ".ppppp.",
  "..ppp..",
  "...p...",
];

const pet = {
  canvas: document.getElementById("pet-canvas"),
  countEl: document.getElementById("pet-count"),
  scale: 5,           // 픽셀 한 칸 = 5px
  x: 40,
  y: 0,               // 점프 높이
  vy: 0,
  dir: 1,             // 1 오른쪽, -1 왼쪽
  speed: 42,          // 초당 px
  frame: 0,
  frameTime: 0,
  pause: 0,           // 잠깐 멈춰 서 있는 시간
  hearts: [],
  count: store.get("petCount", 0),
  colors: {},

  init() {
    this.ctx = this.canvas.getContext("2d");
    this.countEl.textContent = this.count;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("click", (e) => this.handleClick(e));

    if (reduceMotion) {
      // 움직임 줄이기 설정이면 가운데에 가만히 서 있기
      this.x = this.width / 2 - (18 * this.scale) / 2;
      this.draw();
    } else {
      this.last = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }
  },

  readColors() {
    const css = getComputedStyle(root);
    const dark = root.getAttribute("data-theme") === "dark";
    this.colors = {
      o: "#1b1f3b",
      f: dark ? "#f3f0ff" : "#ffffff",
      s: dark ? "#b8bfe3" : "#c3c9e6",
      e: "#1b1f3b",
      n: "#1b1f3b",
      p: css.getPropertyValue("--heart").trim() || "#ff5c80",
    };
    if (reduceMotion && this.ctx) this.draw();
  },

  resize() {
    const ratio = window.devicePixelRatio || 1;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.scale = this.width < 500 ? 5 : 6;
    this.x = Math.min(this.x, this.width - 18 * this.scale - 8);
    if (reduceMotion) this.draw();
  },

  /* 글자 지도를 보고 칸마다 사각형을 칠함 */
  drawSprite(rows, left, top, size, flip) {
    const ctx = this.ctx;
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const key = row[c];
        if (key === ".") continue;
        const col = flip ? row.length - 1 - c : c;
        ctx.fillStyle = this.colors[key];
        ctx.fillRect(Math.round(left + col * size), Math.round(top + r * size), size, size);
      }
    });
  },

  dogBox() {
    const s = this.scale;
    const w = 18 * s;
    const h = 13 * s;
    return { left: this.x, top: this.height - h - this.y, w, h };
  },

  handleClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const box = this.dogBox();
    const hit =
      mx >= box.left - 10 && mx <= box.left + box.w + 10 &&
      my >= box.top - 10 && my <= box.top + box.h + 10;
    if (!hit) return;

    this.count += 1;
    this.countEl.textContent = this.count;
    store.set("petCount", this.count);

    if (this.y === 0) this.vy = 260;   // 땅에 있을 때만 점프
    this.hearts.push({ x: box.left + box.w / 2, y: box.top, life: 1 });

    if (reduceMotion) {
      this.draw();
      setTimeout(() => { this.hearts = []; this.draw(); }, 700);
    }
    if (this.count % 10 === 0) showToast(`${this.count}번째 쓰다듬기! 강아지가 신났어요`);
  },

  update(dt) {
    // 점프 (중력)
    if (this.y > 0 || this.vy > 0) {
      this.vy -= 900 * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      if (this.y === 0) this.vy = 0;
    }

    // 걷기와 멈추기
    if (this.pause > 0) {
      this.pause -= dt;
    } else {
      this.x += this.speed * this.dir * dt;
      const maxX = this.width - 18 * this.scale - 8;
      if (this.x <= 8) { this.x = 8; this.dir = 1; }
      if (this.x >= maxX) { this.x = maxX; this.dir = -1; }
      if (Math.random() < dt * 0.25) this.pause = 1 + Math.random() * 1.5;

      this.frameTime += dt;
      if (this.frameTime > 0.18) { this.frame = 1 - this.frame; this.frameTime = 0; }
    }

    // 하트는 위로 떠오르며 사라짐
    this.hearts.forEach((h) => { h.y -= 50 * dt; h.life -= dt * 0.9; });
    this.hearts = this.hearts.filter((h) => h.life > 0);
  },

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    const s = this.scale;
    const box = this.dogBox();
    const flip = this.dir === -1;
    const legs = DOG_LEGS[this.pause > 0 || this.y > 0 ? 0 : this.frame];

    this.drawSprite(DOG_BODY, box.left, box.top, s, flip);
    this.drawSprite(legs, box.left, box.top + DOG_BODY.length * s, s, flip);

    this.hearts.forEach((h) => {
      ctx.globalAlpha = Math.max(0, h.life);
      this.drawSprite(HEART, h.x - 3.5 * 4, h.y - 30, 4, false);
      ctx.globalAlpha = 1;
    });
  },

  loop(now) {
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.update(dt);
    this.draw();
    requestAnimationFrame((t) => this.loop(t));
  },
};

/* 저장된 테마 → 없으면 기기 설정을 따름 */
const savedTheme = store.get("theme", null);
const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
applyTheme(savedTheme || (systemDark ? "dark" : "light"));
pet.init();

/* =========================================================
   4. 프로젝트 분야 고르기
   ========================================================= */
const filterBtns = document.querySelectorAll(".filter");
const projects = document.querySelectorAll(".project");
const emptyNote = document.querySelector(".empty-note");

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const filter = btn.dataset.filter;
    filterBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });

    let shown = 0;
    projects.forEach((project) => {
      const match = filter === "all" || project.dataset.category === filter;
      project.hidden = !match;
      if (match) shown += 1;
    });
    emptyNote.hidden = shown > 0;
  });
});

/* =========================================================
   5. 방명록
   ========================================================= */
const form = document.getElementById("guest-form");
const nameInput = document.getElementById("guest-name");
const messageInput = document.getElementById("guest-message");
const charCount = document.getElementById("char-count");
const formError = document.getElementById("form-error");
const guestList = document.getElementById("guest-list");
const guestEmpty = document.getElementById("guest-empty");

let entries = store.get("guestbook", []);

function formatDate(time) {
  const d = new Date(time);
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
}

function renderGuestbook() {
  guestList.innerHTML = "";
  entries.forEach((entry) => {
    const li = document.createElement("li");
    li.className = "guest-item";

    const head = document.createElement("div");
    head.className = "guest-item-head";

    const name = document.createElement("span");
    name.className = "guest-name";
    name.textContent = entry.name;          // textContent 로 넣어서 HTML 주입을 막음

    const date = document.createElement("span");
    date.className = "guest-date";
    date.textContent = formatDate(entry.time);

    const message = document.createElement("p");
    message.className = "guest-message";
    message.textContent = entry.message;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "guest-delete";
    del.textContent = "지우기";
    del.addEventListener("click", () => {
      entries = entries.filter((e) => e.id !== entry.id);
      store.set("guestbook", entries);
      renderGuestbook();
      showToast("글을 지웠어요");
    });

    head.append(name, date);
    li.append(head, message, del);
    guestList.append(li);
  });
  guestEmpty.hidden = entries.length > 0;
}

messageInput.addEventListener("input", () => {
  charCount.textContent = messageInput.value.length;
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const message = messageInput.value.trim();

  if (!name) {
    formError.textContent = "이름을 적어 주세요.";
    nameInput.focus();
    return;
  }
  if (!message) {
    formError.textContent = "남길 말을 적어 주세요.";
    messageInput.focus();
    return;
  }

  formError.textContent = "";
  entries.unshift({ id: Date.now(), name, message, time: Date.now() });
  store.set("guestbook", entries);
  renderGuestbook();
  form.reset();
  charCount.textContent = "0";
  showToast("방명록에 남겼어요");
});

renderGuestbook();

/* =========================================================
   6. 이메일 복사, 연도
   ========================================================= */
document.querySelectorAll(".copy-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
      showToast("이메일 주소를 복사했어요");
    } catch (e) {
      showToast("복사가 안 되면 주소를 길게 눌러 복사해 주세요");
    }
  });
});

document.getElementById("year").textContent = new Date().getFullYear();
