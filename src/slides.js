/**
 * 幻灯片驱动层：
 *   0. 封面（3D 旋转专辑墙，无音乐）
 *   1-6. 六首曲目（讲解低音量 / 一键跳高潮）
 *   7. 谢谢大家
 *
 * 仍然保留「滚动翻页 + 切歌 + 歌词/背景联动」的结构。
 */
import { TRACKS } from "./tracks.js";
import { initPlayer } from "./main.js";
import { initLeftBackground } from "./leftBg.js";

const pad = (n) => String(n).padStart(2, "0");
const TOTAL = TRACKS.length;
const LAST_PAGE = TOTAL + 1;
const DUCK_VOLUME = 0.2;
const HOME_ACCENT = "#7fd4ff";
const THANKS_ACCENT = "#b98cff";
const deck = document.getElementById("deck");

/* 统一图标：24 视框、线性描边、currentColor，按钮内统一 16px */
const ICONS = {
  arrow: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>',
  prev: '<path d="M18 5.5v13L8.5 12z" fill="currentColor" stroke="none"/><path d="M6 5v14"/>',
  next: '<path d="M6 5.5v13L15.5 12z" fill="currentColor" stroke="none"/><path d="M18 5v14"/>',
  bolt: '<path d="M13.2 2.5 4.8 13.2h5.6L10.8 21.5 19.2 10.8h-5.6z"/>',
  volume: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  back: '<path d="M4 4v6h6"/><path d="M20 12a8 8 0 1 1-2.3-5.7L4 10"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>'
};
const icon = (name, cls = "ico") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const PAGES = [
  { kind: "home", accent: HOME_ACCENT },
  ...TRACKS.map((track) => ({ kind: "track", track, accent: track.accent })),
  { kind: "thanks", accent: THANKS_ACCENT }
];

const clock = (seconds) => {
  const value = Math.max(0, Math.round(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
};

/* ------------------------------------------------------------ 生成页面 */
const orbitItems = TRACKS.map(
  (track, i) => `
    <figure class="orbit-item" style="--i:${i}; --accent:${track.accent}" title="${track.title} · ${track.artist}">
      <img src="${track.cover}" alt="${track.title} 封面" draggable="false">
      <span class="orbit-gloss" aria-hidden="true"></span>
    </figure>`
).join("");

const homePage = `
  <section class="slide cover-slide" data-kind="home" data-index="0" data-accent="${HOME_ACCENT}" data-active="true">
    <div class="cover-copy">
      <div class="cover-kicker"><span></span> A SIX-TRACK SET · 电子音乐分享</div>
      <h1 class="cover-title">电子<span>·</span>六首</h1>
      <p class="cover-lead">从 Melodic Trap 到国风 Future Bass，<br>六首曲子，六种把情绪推到顶点的方式。</p>
      <div class="cover-actions">
        <button class="cover-start" type="button" data-go="1">开始聆听 ${icon("arrow")}</button>
        <span class="cover-hint"><i></i> 滚轮 / 空格 翻页</span>
      </div>
      <div class="cover-facts">
        <span><b>${pad(TOTAL)}</b> TRACKS</span>
        <span><b>2014</b> — 2020</span>
        <span><b>22</b> MIN</span>
      </div>
      <nav class="slide-idx cover-idx" aria-label="页面导航"></nav>
    </div>

    <div class="cover-stage" aria-label="六张专辑封面组成的旋转环">
      <div class="orbit-glow" aria-hidden="true"></div>
      <div class="orbit-halo" aria-hidden="true"></div>
      <div class="cover-orbit">
        <div class="orbit-ring">${orbitItems}</div>
        <div class="orbit-core"><b>${pad(TOTAL)}</b><span>TRACKS</span></div>
      </div>
      <div class="cover-stage-note">按风格与年代排序 · 2014 — 2020</div>
    </div>
  </section>`;

const trackPages = TRACKS.map(
  (track, i) => `
    <section class="slide slide--track" data-kind="track" data-track="${i}" data-index="${i + 1}" data-accent="${track.accent}" data-active="false">
      <div class="copy">
        <div class="copy-index">${pad(i + 1)}<em>/ ${pad(TOTAL)}</em></div>
        <div class="copy-tag">${track.tag}</div>
        <h1 class="copy-title">${track.title}</h1>
        <div class="copy-sub">
          <div class="copy-artist">${track.artist}</div>
          <div class="copy-album">${track.album}</div>
        </div>
        <div class="copy-desc">
          <p class="copy-desc-short">${track.desc}</p>
          <p class="copy-desc-long">${track.longDesc || track.desc}</p>
        </div>
        <ul class="copy-meta">
          <li><span>时长</span><b data-role="duration">--:--</b></li>
          <li><span>风格</span><b>${track.style}</b></li>
          <li><span>年份</span><b>${track.year}</b></li>
          <li><span>高潮</span><b>${clock(track.climax)}</b></li>
        </ul>
        <p class="copy-note">${track.note}</p>
        <nav class="slide-idx" aria-label="曲目导航"></nav>
      </div>

      <div id="player">
        <div class="album-panel">
          <img class="album-square" src="${track.cover}" alt="${track.title} 封面">
          <div class="song-info">
            <div class="song-title">${track.title}</div>
            <div class="song-detail">${track.artist}</div>
            <div class="song-artist">${track.style}</div>
          </div>
        </div>

        <div class="player-note" aria-hidden="true">
          <span class="player-note-kicker">INSTRUMENTAL</span>
          <b>${track.title}</b>
          <em>${track.instrumentalText || "这首没有人声，把注意力交给合成器。"}</em>
        </div>

        <div class="climax-flash" aria-hidden="true"></div>
      </div>

      <div class="climax-dock" data-climax-dock>
        <div class="climax-head">
          <span class="climax-orb" aria-hidden="true"></span>
          <div class="climax-copy">
            <span class="climax-kicker">高潮点 · CLIMAX <b>${clock(track.climax)}</b></span>
            <span class="climax-state" data-climax-state data-mode="duck">讲解中 · 音量 ${Math.round(DUCK_VOLUME * 100)}%</span>
          </div>
        </div>
        <div class="climax-actions">
          <button class="climax-btn" type="button" data-climax-btn title="${track.climaxNote}（快捷键 C）">
            ${icon("bolt")} 一键到高潮
          </button>
          <button class="climax-duck" type="button" data-duck-btn title="压低音量，继续讲解（快捷键 V）">
            ${icon("volume")} 讲解
          </button>
        </div>
      </div>

      <aside class="slide-side" aria-hidden="true">
        <b>${track.title}</b><span>${track.artist}</span><i></i><span>${pad(i + 1)} / ${pad(TOTAL)}</span>
      </aside>
    </section>`
).join("");

const thanksPage = `
  <section class="slide thanks-slide" data-kind="thanks" data-index="${LAST_PAGE}" data-accent="${THANKS_ACCENT}" data-active="false">
    <div class="thanks-inner">
      <span class="thanks-kicker">THE END · 2014 — 2020</span>
      <h1 class="thanks-title">谢谢大家</h1>
      <p class="thanks-sub">六首电子音乐 · 分享完毕</p>
      <span class="thanks-rule" aria-hidden="true"></span>
      <p class="thanks-note">愿每一次 Drop，都刚好落在你需要的时刻。</p>
      <button class="thanks-back" type="button" data-go="0">${icon("back")} 回到封面</button>
      <nav class="slide-idx thanks-idx" aria-label="页面导航"></nav>
    </div>
  </section>`;

deck.innerHTML = homePage + trackPages + thanksPage;

/* ------------------------------------------------------------ 播放器初始化 */
const player = initPlayer();
const leftBg = initLeftBackground({ preset: "tide", color: HOME_ACCENT });
const audio = player.audio;
audio.volume = DUCK_VOLUME;

/* ------------------------------------------------------------ 元素与状态 */
const slides = Array.from(deck.querySelectorAll(".slide"));
const navGroups = Array.from(deck.querySelectorAll(".slide-idx"));
const playBtn = document.getElementById("playBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const progressBar = document.getElementById("progress-slider");
const currentTimeEl = document.getElementById("current-time");
const totalTimeEl = document.getElementById("total-time");
const climaxTick = document.getElementById("climaxTick");

let currentTrack = -1;
let volumeMode = "duck";
let volumeRaf = 0;
let climaxFlashTimer = 0;
let trackIntroTimer = 0;

const pageOf = (index) => PAGES[index] || PAGES[0];
const isTrackPage = (index) => pageOf(index).kind === "track";

/* ------------------------------------------------------------ 页码点 */
navGroups.forEach((group) => {
  PAGES.forEach((page, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.dataset.go = String(i);
    dot.title =
      page.kind === "home"
        ? "封面"
        : page.kind === "thanks"
          ? "谢谢大家"
          : `第 ${i} 首 · ${page.track.title}`;
    dot.setAttribute("aria-current", i === 0 ? "true" : "false");
    group.appendChild(dot);
  });
});

function updateIndexUI(index) {
  navGroups.forEach((group) => {
    Array.from(group.children).forEach((el, i) => {
      el.setAttribute("aria-current", i === index ? "true" : "false");
    });
  });
  const accent = pageOf(index).accent;
  document.documentElement.style.setProperty("--accent", accent);
  leftBg?.setColor(accent);
}

/* ------------------------------------------------------------ 音量 */
function setPlayIcon() {
  if (playBtn) playBtn.innerHTML = icon(audio.paused ? "play" : "pause", "ico ctrl-ico");
}

function stopVolumeFade() {
  if (volumeRaf) cancelAnimationFrame(volumeRaf);
  volumeRaf = 0;
}

function fadeVolume(target, duration = 700) {
  stopVolumeFade();
  const from = audio.volume;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    audio.volume = Math.max(0, Math.min(1, from + (target - from) * eased));
    if (p < 1) volumeRaf = requestAnimationFrame(tick);
    else volumeRaf = 0;
  };
  volumeRaf = requestAnimationFrame(tick);
}

function updateDockStates() {
  document.querySelectorAll("[data-climax-state]").forEach((el) => {
    el.dataset.mode = volumeMode;
    el.textContent =
      volumeMode === "climax"
        ? "高潮 · 音量 100%"
        : `讲解中 · 音量 ${Math.round(DUCK_VOLUME * 100)}%`;
  });
  document.body.dataset.volume = volumeMode;
}

function resetNarrationVolume() {
  stopVolumeFade();
  volumeMode = "duck";
  audio.volume = DUCK_VOLUME;
  updateDockStates();
}

function duckForNarration() {
  volumeMode = "duck";
  fadeVolume(DUCK_VOLUME, 450);
  updateDockStates();
}

function goClimaxVolume() {
  volumeMode = "climax";
  fadeVolume(1, 800);
  updateDockStates();
}

function flashClimax() {
  const slide = slides[slider.index];
  if (!slide) return;
  clearTimeout(climaxFlashTimer);
  slide.classList.remove("is-climax-hit");
  // 强制重排，让动画可以连续触发
  void slide.offsetWidth;
  slide.classList.add("is-climax-hit");
  climaxFlashTimer = window.setTimeout(() => {
    slide.classList.remove("is-climax-hit");
  }, 1200);
}

/* ------------------------------------------------------------ 高潮点 */
function updateClimaxTick() {
  if (!climaxTick) return;
  const page = pageOf(slider.index);
  if (
    page.kind !== "track" ||
    !Number.isFinite(audio.duration) ||
    audio.duration <= 0
  ) {
    climaxTick.style.display = "none";
    return;
  }
  const pct = Math.max(
    0,
    Math.min(100, (page.track.climax / audio.duration) * 100)
  );
  climaxTick.style.display = "block";
  climaxTick.style.left = `${pct}%`;
  climaxTick.title = `高潮点 ${clock(page.track.climax)} · ${page.track.climaxNote}`;
}

function jumpToClimax() {
  const page = pageOf(slider.index);
  if (page.kind !== "track") return;

  const seek = () => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : page.track.climax;
    audio.currentTime = Math.max(
      0,
      Math.min(page.track.climax, Math.max(0, duration - 0.08))
    );
  };

  if (audio.readyState >= 1) seek();
  else audio.addEventListener("loadedmetadata", seek, { once: true });

  if (audio.paused) audio.play().catch(() => {});
  goClimaxVolume();
  flashClimax();
}

/* ------------------------------------------------------------ 切歌 */
function markDuration(index) {
  const badge = slides[index + 1]?.querySelector('[data-role="duration"]');
  if (!badge || !Number.isFinite(audio.duration)) return;
  badge.textContent = clock(audio.duration);
}

function switchTrack(index, { autoplay = false } = {}) {
  if (!TRACKS[index]) return;
  const track = TRACKS[index];

  if (currentTrack !== index) {
    currentTrack = index;
    player.setAlbum(track.cover);
    player.loadLyric(track.lrc);
    audio.src = track.src;
    audio.load();
  }

  resetNarrationVolume();
  updateClimaxTick();

  if (autoplay) {
    audio.play().catch(() => setPlayIcon());
  } else {
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      /* 尚未加载元数据时忽略 */
    }
    setPlayIcon();
  }
}

/* ------------------------------------------------------------ 翻页 */
function startTrackIntro(index, isTrack) {
  window.clearTimeout(trackIntroTimer);
  slides.forEach((slide) => delete slide.dataset.intro);
  if (!isTrack) return;

  const slide = slides[index];
  slide.dataset.intro = "focus";
  trackIntroTimer = window.setTimeout(() => {
    if (slide.dataset.active === "true") slide.dataset.intro = "done";
  }, 5000);
}

function enterPage(index, { autoplay = false } = {}) {
  const page = pageOf(index);
  document.body.dataset.page = page.kind;

  if (page.kind === "track") {
    switchTrack(index - 1, { autoplay });
  } else {
    audio.pause();
    setPlayIcon();
    stopVolumeFade();
    volumeMode = "duck";
    updateDockStates();
    updateClimaxTick();
    if (page.kind === "home") document.body.dataset.volume = "duck";
  }
  startTrackIntro(index, page.kind === "track");
}

const slider = {
  index: 0,
  lockUntil: 0,
  goTo(next, { autoplay = null } = {}) {
    const max = slides.length - 1;
    const target = Math.max(0, Math.min(max, next));
    if (target === this.index) return;

    const from = this.index;
    const wasPlaying = !audio.paused;
    const fromTrack = pageOf(from).kind === "track";

    this.index = target;
    this.lockUntil = performance.now() + 650;

    slides.forEach((s, i) => {
      s.dataset.active = i === target ? "true" : "false";
    });
    slides[target].scrollIntoView({ behavior: "smooth", block: "start" });
    updateIndexUI(target);

    const shouldPlay =
      autoplay !== null
        ? autoplay
        : wasPlaying && fromTrack && pageOf(target).kind === "track";
    enterPage(target, { autoplay: shouldPlay });
  }
};

/* ------------------------------------------------------------ 导航事件 */
deck.addEventListener("click", (event) => {
  const goBtn = event.target.closest("[data-go]");
  if (goBtn) {
    event.preventDefault();
    slider.goTo(Number(goBtn.dataset.go));
    return;
  }
  if (event.target.closest("[data-climax-btn]")) {
    event.preventDefault();
    jumpToClimax();
    return;
  }
  if (event.target.closest("[data-duck-btn]")) {
    event.preventDefault();
    duckForNarration();
  }
});

deck.addEventListener(
  "wheel",
  (e) => {
    if (performance.now() < slider.lockUntil) {
      e.preventDefault();
      return;
    }
    const atEdge =
      (e.deltaY > 0 && slider.index === slides.length - 1) ||
      (e.deltaY < 0 && slider.index === 0);
    if (atEdge) return;
    e.preventDefault();
    if (Math.abs(e.deltaY) < 6) return;
    slider.goTo(slider.index + (e.deltaY > 0 ? 1 : -1));
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

  const keyMap = {
    ArrowDown: 1,
    ArrowRight: 1,
    ArrowUp: -1,
    ArrowLeft: -1,
    PageDown: 1,
    PageUp: -1,
    " ": e.shiftKey ? -1 : 1
  };

  if (e.key === "Home") {
    e.preventDefault();
    slider.goTo(0);
  } else if (e.key === "End") {
    e.preventDefault();
    slider.goTo(slides.length - 1);
  } else if (keyMap[e.key]) {
    e.preventDefault();
    slider.goTo(slider.index + keyMap[e.key]);
  } else if (e.key === "c" || e.key === "C") {
    if (isTrackPage(slider.index)) {
      e.preventDefault();
      jumpToClimax();
    }
  } else if (e.key === "v" || e.key === "V") {
    if (isTrackPage(slider.index)) {
      e.preventDefault();
      duckForNarration();
    }
  }
});

/* 触屏 */
let touchStartY = null;
deck.addEventListener(
  "touchstart",
  (e) => {
    touchStartY = e.touches[0]?.clientY ?? null;
  },
  { passive: true }
);
deck.addEventListener(
  "touchend",
  (e) => {
    if (touchStartY === null) return;
    const dy = touchStartY - (e.changedTouches[0]?.clientY ?? touchStartY);
    touchStartY = null;
    if (Math.abs(dy) < 50) return;
    if (performance.now() < slider.lockUntil) return;
    slider.goTo(slider.index + (dy > 0 ? 1 : -1));
  },
  { passive: true }
);

/* ------------------------------------------------------------ 播放器按钮 */
playBtn?.addEventListener("click", () => {
  if (!audio.src) return;
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
});

nextBtn?.addEventListener("click", () => {
  if (slider.index >= slides.length - 1) return;
  slider.goTo(slider.index + 1);
});

prevBtn?.addEventListener("click", () => {
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  if (slider.index === 0) return;
  slider.goTo(slider.index - 1);
});

audio.addEventListener("play", () => {
  setPlayIcon();
  document.body.dataset.playing = "true";
});
audio.addEventListener("pause", () => {
  setPlayIcon();
  document.body.dataset.playing = "false";
});
audio.addEventListener("loadedmetadata", () => {
  markDuration(currentTrack);
  updateClimaxTick();
});
audio.addEventListener("durationchange", updateClimaxTick);
audio.addEventListener("seeked", updateClimaxTick);
audio.addEventListener("timeupdate", () => {
  if (!audio.duration) return;
  const progress = (audio.currentTime / audio.duration) * 100;
  if (progressBar) {
    progressBar.value = progress;
    progressBar.style.background = `linear-gradient(to right, #ffffff50 0%, #ffffff50 ${progress}%, #55555550 ${progress}%, #55555550 100%)`;
  }
  const cm = Math.floor(audio.currentTime / 60);
  const cs = Math.floor(audio.currentTime % 60).toString().padStart(2, "0");
  const tm = Math.floor(audio.duration / 60);
  const ts = Math.floor(audio.duration % 60).toString().padStart(2, "0");
  if (currentTimeEl) currentTimeEl.textContent = `${cm}:${cs}`;
  if (totalTimeEl) totalTimeEl.textContent = `${tm}:${ts}`;
});

progressBar?.addEventListener("input", () => {
  if (!audio.duration) return;
  audio.currentTime = (progressBar.value / 100) * audio.duration;
});

audio.addEventListener("ended", () => {
  const next = slider.index + 1;
  if (next >= slides.length) return;
  slider.goTo(next, { autoplay: pageOf(next).kind === "track" });
});

/* ------------------------------------------------------------ 首屏 */
document.body.dataset.page = "home";
document.body.dataset.volume = "duck";
updateDockStates();
updateIndexUI(0);
setPlayIcon();

/* 支持 ?start=3 直接打开第 3 首（便于演示 / 截图），?page=thanks 直接看尾页 */
const params = new URLSearchParams(location.search);
const startParam = Number(params.get("start")) || 0;
let startPage = 0;
if (params.get("page") === "thanks") startPage = LAST_PAGE;
else if (startParam >= 1 && startParam <= TOTAL) startPage = startParam;

if (startPage > 0) {
  slides.forEach((s, i) => {
    s.dataset.active = i === startPage ? "true" : "false";
  });
  slider.index = startPage;
  deck.scrollTop = slides[startPage].offsetTop;
  updateIndexUI(startPage);
  enterPage(startPage, { autoplay: false });
}

/* ============================================================
   歌词诊断：点控制条最右边的脉冲图标，或按 Shift + D
   ============================================================ */
const debugBox = document.getElementById("debugBox");
const debugBtn = document.getElementById("debugBtn");

function describe(el) {
  if (!el) return "（元素不存在）";
  const r = el.getBoundingClientRect();
  const c = getComputedStyle(el);
  return [
    `  元素  : ${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]}`,
    `  位置  : x=${Math.round(r.x)} y=${Math.round(r.y)} w=${Math.round(r.width)} h=${Math.round(r.height)}`,
    `  样式  : position=${c.position} visibility=${c.visibility} display=${c.display} z=${c.zIndex}`
  ].join("\n");
}

function runDiagnostics() {
  const lines = [
    `视口 ${innerWidth}×${innerHeight} | 当前第 ${slider.index + 1} / ${slides.length} 页`
  ];
  slides.forEach((slide, i) => {
    const lp = slide.querySelector("#player .amll-lyric-player");
    const lineCount = slide.querySelectorAll('[data-amll-role="line"]').length;
    lines.push(`\n【第 ${i + 1} 页】${slide.dataset.active === "true" ? "（当前）" : ""}`);
    lines.push(describe(slide.querySelector("#player")));
    lines.push(describe(lp));
    lines.push(`  歌词行数: ${lineCount}`);
  });
  return lines.join("\n");
}

function toggleDebug() {
  if (!debugBox) return;
  const open = debugBox.style.display === "block";
  debugBox.style.display = open ? "none" : "block";
  debugBox.textContent = runDiagnostics();
}

debugBtn?.addEventListener("click", toggleDebug);
window.addEventListener("keydown", (e) => {
  if (e.shiftKey && (e.key === "D" || e.key === "d")) toggleDebug();
});

window.__deck = {
  slider,
  TRACKS,
  PAGES,
  jumpToClimax,
  duckForNarration,
  get index() {
    return slider.index;
  },
  get volumeMode() {
    return volumeMode;
  }
};
