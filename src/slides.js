/**
 * 幻灯片驱动层：
 *   0. 封面（3D 旋转专辑墙，无音乐）
 *   1-6. 六首曲目（讲解低音量 / 一键跳高潮）
 *   7. 谢谢大家
 *   8. 隐藏环节（默认不存在：只有在尾页被解锁后才创建出来）
 *
 * 仍然保留「滚动翻页 + 切歌 + 歌词/背景联动」的结构。
 */
import { TRACKS, HIDDEN_TRACK, HIDDEN_PROMPT } from "./tracks.js";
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
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  up: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  down: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
  dot: '<circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/>'
};
const icon = (name, cls = "ico") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const PAGES = [
  { kind: "home", accent: HOME_ACCENT },
  ...TRACKS.map((track) => ({ kind: "track", track, accent: track.accent })),
  { kind: "thanks", accent: THANKS_ACCENT }
];

/* 每一页右侧的上下翻页按钮（内容由 slides.js 初始化后填进去） */
const pager = (side = "") => `
  <nav class="slide-pager${side ? ` slide-pager--${side}` : ""}" aria-label="上下翻页" data-pager>
    <button type="button" class="pager-btn" data-step="-1" title="上一页（↑）" aria-label="上一页">
      ${icon("up", "ico pager-ico")}
    </button>
    <span class="pager-count" data-pager-count>01 / 06</span>
    <button type="button" class="pager-btn" data-step="1" title="下一页（↓）" aria-label="下一页">
      ${icon("down", "ico pager-ico")}
    </button>
  </nav>`;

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
      <div class="cover-kicker"><span></span> ELECTRONIC MUSIC　/　Wu &amp; Sun</div>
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

    ${pager()}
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

      ${pager("side")}
    </section>`
).join("");

const thanksPage = `
  <section class="slide thanks-slide" data-kind="thanks" data-index="${LAST_PAGE}" data-accent="${THANKS_ACCENT}" data-active="false">
    <div class="thanks-inner">
      <span class="thanks-kicker">THE END · 2014 — 2020</span>
      <h1 class="thanks-title">谢谢↗你们~</h1>
      <p class="thanks-sub">六首电子音乐 · 分享完毕</p>
      <span class="thanks-rule" aria-hidden="true"></span>
      <p class="thanks-note">愿每一次 Drop，都刚好落在你需要的时刻。</p>
      <div class="thanks-actions">
        <button class="thanks-back" type="button" data-go="0">${icon("back")} 回到封面</button>
        <button class="thanks-secret" type="button" data-open-hidden title="再听一首">
          ${icon("dot")} 再听一首
        </button>
      </div>
      <nav class="slide-idx thanks-idx" aria-label="页面导航"></nav>
    </div>

    ${pager()}
  </section>`;

/* 隐藏环节：解锁后才插入 deck，任何前置页面都不出现它 */
const hiddenPage = () => `
  <section class="slide slide--track slide--hidden" data-kind="hidden" data-index="${LAST_PAGE + 1}" data-accent="${HIDDEN_TRACK.accent}" data-active="false">
    <div class="copy">
      <div class="copy-index">${pad(TOTAL + 1)}<em>/ ${pad(TOTAL + 1)} · 隐藏</em></div>
      <div class="copy-tag">${HIDDEN_TRACK.tag}</div>
      <h1 class="copy-title">${HIDDEN_TRACK.title}<span class="copy-title-tail">（${HIDDEN_TRACK.subtitle}）</span></h1>
      <div class="copy-sub">
        <div class="copy-artist">${HIDDEN_TRACK.artist}</div>
        <div class="copy-album">${HIDDEN_TRACK.album}</div>
      </div>
      <div class="copy-desc">
        <p class="copy-desc-short">${HIDDEN_TRACK.desc}</p>
        <p class="copy-desc-long">${HIDDEN_TRACK.longDesc}</p>
      </div>
      <ul class="copy-meta">
        <li><span>时长</span><b data-role="duration">--:--</b></li>
        <li><span>风格</span><b>${HIDDEN_TRACK.style}</b></li>
        <li><span>BPM</span><b>${HIDDEN_TRACK.bpm}</b></li>
        <li><span>高潮</span><b>${clock(HIDDEN_TRACK.climax)}</b></li>
      </ul>
      <details class="prompt-card">
        <summary><span class="prompt-kicker">PROMPT</span><span class="prompt-hint">这首曲子被这样描述出来</span></summary>
        <p>${HIDDEN_PROMPT}</p>
      </details>
      <p class="copy-note">${HIDDEN_TRACK.note}</p>
      <button class="hidden-back" type="button" data-go="${LAST_PAGE}">${icon("back")} 回到尾页</button>
      <nav class="slide-idx" aria-label="隐藏曲目导航"></nav>
    </div>

    <div id="player">
      <div class="album-panel">
        <img class="album-square" src="${HIDDEN_TRACK.cover}" alt="${HIDDEN_TRACK.title} 封面">
        <div class="song-info">
          <div class="song-title">${HIDDEN_TRACK.title}</div>
          <div class="song-detail">${HIDDEN_TRACK.artist}</div>
          <div class="song-artist">${HIDDEN_TRACK.style}</div>
        </div>
      </div>

      <div class="climax-flash" aria-hidden="true"></div>
    </div>

    <div class="climax-dock" data-climax-dock>
      <div class="climax-head">
        <span class="climax-orb" aria-hidden="true"></span>
        <div class="climax-copy">
          <span class="climax-kicker">高潮点 · CLIMAX <b>${clock(HIDDEN_TRACK.climax)}</b></span>
          <span class="climax-state" data-climax-state data-mode="duck">讲解中 · 音量 ${Math.round(DUCK_VOLUME * 100)}%</span>
        </div>
      </div>
      <div class="climax-actions">
        <button class="climax-btn" type="button" data-climax-btn title="${HIDDEN_TRACK.climaxNote}（快捷键 C）">
          ${icon("bolt")} 一键到高潮
        </button>
        <button class="climax-duck" type="button" data-duck-btn title="压低音量，继续讲解（快捷键 V）">
          ${icon("volume")} 讲解
        </button>
      </div>
    </div>

    <aside class="slide-side" aria-hidden="true">
      <b>${HIDDEN_TRACK.title}</b><span>${HIDDEN_TRACK.artist}</span><i></i><span>HIDDEN</span>
    </aside>

    ${pager("side")}
  </section>`;

deck.innerHTML = homePage + trackPages + thanksPage;

/* ------------------------------------------------------------ 播放器初始化 */
const player = initPlayer();
const leftBg = initLeftBackground({ preset: "tide", color: HOME_ACCENT });
const audio = player.audio;
audio.volume = DUCK_VOLUME;

/* ------------------------------------------------------------ 音频预缓存
   开启页面时先把所有曲目 fetch 成 Blob，全部就绪后再隐藏 loading。
   track.src 被换成 blob: URL，播放器逻辑完全不用改。 */
const ALL_TRACKS = [...TRACKS, HIDDEN_TRACK];
function preloadAudio(tracks) {
  const screen = document.getElementById("loading-screen");
  const fill = document.getElementById("loader-fill");
  const percent = document.getElementById("loader-percent");
  let done = 0;
  const total = tracks.length;
  const setProgress = () => {
    const pct = Math.round((done / total) * 100);
    if (fill) fill.style.width = `${pct}%`;
    if (percent) percent.textContent = `${pct}%`;
  };
  const finish = () => {
    if (done < total) return;
    if (screen) screen.classList.add("is-done");
    if (window.__audioReadyResolve) window.__audioReadyResolve();
  };
  tracks.forEach((track) => {
    fetch(track.src)
      .then((res) => {
        if (!res.ok) throw new Error(`${track.src} HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        track.src = URL.createObjectURL(blob);
        done += 1;
        setProgress();
        finish();
      })
      .catch((err) => {
        console.error("[预缓存] 失败，回退原地址：", track.src, err);
        done += 1;
        setProgress();
        finish();
      });
  });
}
window.__audioReady = new Promise((resolve) => { window.__audioReadyResolve = resolve; });
preloadAudio(ALL_TRACKS);

/* ------------------------------------------------------------ 元素与状态 */
let slides = Array.from(deck.querySelectorAll(".slide"));
let navGroups = [];
const playBtn = document.getElementById("playBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const progressBar = document.getElementById("progress-slider");
const currentTimeEl = document.getElementById("current-time");
const totalTimeEl = document.getElementById("total-time");
const climaxTick = document.getElementById("climaxTick");

let currentTrackId = "";
let volumeMode = "duck";
let volumeRaf = 0;
let climaxFlashTimer = 0;
let trackIntroTimer = 0;
let unlocked = false;

const pageOf = (index) => PAGES[index] || PAGES[0];
const isTrackPage = (index) => Boolean(pageOf(index).track);

/* ------------------------------------------------------------ 页码点 */
function navDotTitle(page, index) {
  if (page.kind === "home") return "封面";
  if (page.kind === "thanks") return "谢谢大家";
  if (page.kind === "hidden") return "隐藏曲目";
  return `第 ${index} 首 · ${page.track.title}`;
}

function buildNavDots() {
  navGroups = Array.from(deck.querySelectorAll(".slide-idx"));
  navGroups.forEach((group) => {
    group.innerHTML = "";
    PAGES.forEach((page, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.dataset.go = String(i);
      dot.title = navDotTitle(page, i);
      dot.setAttribute("aria-current", i === slider.index ? "true" : "false");
      group.appendChild(dot);
    });
  });
}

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

/* ------------------------------------------------------------ 上下翻页按钮
   每一页右侧都有一组：上一页 / 当前页 / 下一页。
   到第一页和最后一页时按钮变成禁用态，页码会随页数变化（解锁后变成 7 页）。
   ------------------------------------------------------------ */
function refreshPager(index) {
  const total = slides.length;
  slides.forEach((slide, i) => {
    const nav = slide.querySelector("[data-pager]");
    if (!nav) return;
    const label = nav.querySelector("[data-pager-count]");
    if (label) label.textContent = `${pad(i + 1)} / ${pad(total)}`;
    nav.querySelectorAll("[data-step]").forEach((btn) => {
      const step = Number(btn.dataset.step);
      const target = i + step;
      const off = target < 0 || target > total - 1;
      btn.disabled = off;
      btn.title = off
        ? step < 0
          ? "已经是第一页"
          : "已经是最后一页"
        : `${step < 0 ? "上一页" : "下一页"}（${step < 0 ? "↑" : "↓"}）· ${navDotTitle(pageOf(target), target)}`;
    });
  });
  const pageNum = document.getElementById("pageCount");
  if (pageNum) pageNum.textContent = `${index + 1} / ${total}`;
  const pagerNav = document.querySelector(".custom-controls .deck-pager");
  if (pagerNav) {
    pagerNav.querySelectorAll("[data-step]").forEach((btn) => {
      const target = index + Number(btn.dataset.step);
      btn.disabled = target < 0 || target > total - 1;
    });
  }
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
  const track = pageOf(slider.index).track;
  if (!track || !Number.isFinite(audio.duration) || audio.duration <= 0) {
    climaxTick.style.display = "none";
    return;
  }
  const pct = Math.max(
    0,
    Math.min(100, (track.climax / audio.duration) * 100)
  );
  climaxTick.style.display = "block";
  climaxTick.style.left = `${pct}%`;
  climaxTick.title = `高潮点 ${clock(track.climax)} · ${track.climaxNote}`;
}

function jumpToClimax() {
  const track = pageOf(slider.index).track;
  if (!track) return;

  const seek = () => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : track.climax;
    audio.currentTime = Math.max(
      0,
      Math.min(track.climax, Math.max(0, duration - 0.08))
    );
  };

  if (audio.readyState >= 1) seek();
  else audio.addEventListener("loadedmetadata", seek, { once: true });

  if (audio.paused) audio.play().catch(() => {});
  goClimaxVolume();
  flashClimax();
}

/* ------------------------------------------------------------ 切歌 */
function markDuration(pageIndex) {
  const badge = slides[pageIndex]?.querySelector('[data-role="duration"]');
  if (!badge || !Number.isFinite(audio.duration)) return;
  badge.textContent = clock(audio.duration);
}

function loadTrack(track, { autoplay = false } = {}) {
  if (!track) return;

  if (currentTrackId !== track.id) {
    currentTrackId = track.id;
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
  if (!slide) return;
  slide.dataset.intro = "focus";
  trackIntroTimer = window.setTimeout(() => {
    if (slide.dataset.active === "true") slide.dataset.intro = "done";
  }, 5000);
}

function enterPage(index, { autoplay = false } = {}) {
  const page = pageOf(index);
  document.body.dataset.page = page.kind;

  if (page.track) {
    loadTrack(page.track, { autoplay });
  } else {
    audio.pause();
    setPlayIcon();
    stopVolumeFade();
    volumeMode = "duck";
    updateDockStates();
    updateClimaxTick();
    if (page.kind === "home") document.body.dataset.volume = "duck";
  }
  startTrackIntro(index, Boolean(page.track));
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
    const fromTrack = Boolean(pageOf(from).track);

    this.index = target;
    this.lockUntil = performance.now() + 650;

    slides.forEach((s, i) => {
      s.dataset.active = i === target ? "true" : "false";
    });
    slides[target].scrollIntoView({ behavior: "smooth", block: "start" });
    updateIndexUI(target);
    refreshPager(target);

    const shouldPlay =
      autoplay !== null
        ? autoplay
        : wasPlaying && fromTrack && Boolean(pageOf(target).track);
    enterPage(target, { autoplay: shouldPlay });
  }
};

/* ------------------------------------------------------------ 隐藏环节
   最后一页。解锁之前，它不存在于 DOM、PAGES 与任何导航里，
   所以前面的封面、页码、文案都不会提到它。
   入口：
     · 在尾页敲下 shiguang / siguang
     · 在尾页连点三下「谢谢大家」
     · 地址栏加 ?hidden=1（演示时直接打开）
   ------------------------------------------------------------ */
const SECRET_WORDS = ["shiguang", "siguang"];
let secretBuffer = "";
let thanksClicks = 0;
let thanksClickTimer = 0;

function showUnlockToast(text) {
  let el = document.querySelector(".unlock-toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "unlock-toast";
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = text;
  requestAnimationFrame(() => {
    el.dataset.show = "true";
  });
  window.clearTimeout(showUnlockToast.timer);
  showUnlockToast.timer = window.setTimeout(() => {
    delete el.dataset.show;
  }, 2800);
}

function bumpThanksClicks() {
  thanksClicks += 1;
  window.clearTimeout(thanksClickTimer);
  thanksClickTimer = window.setTimeout(() => {
    thanksClicks = 0;
  }, 900);
  if (thanksClicks >= 3) {
    thanksClicks = 0;
    unlockHidden();
  }
}

function unlockHidden({ jump = true, autoplay = true, silent = false } = {}) {
  if (unlocked) return false;
  unlocked = true;

  /* 页面在这一刻才被创建，前面的 DOM 里从来没有它 */
  deck.insertAdjacentHTML("beforeend", hiddenPage());
  PAGES.push({
    kind: "hidden",
    track: HIDDEN_TRACK,
    accent: HIDDEN_TRACK.accent
  });
  slides = Array.from(deck.querySelectorAll(".slide"));

  const hiddenEl = slides[slides.length - 1];
  const host = hiddenEl.querySelector("#player");
  if (host) player.createStage(host);

  buildNavDots();
  refreshPager(slider.index);
  updateDockStates();
  updateIndexUI(slider.index);

  if (!silent) showUnlockToast("隐藏曲目 · 已解锁");

  if (jump) {
    slider.goTo(slides.length - 1, { autoplay });
    /* 解锁是主动动作，直接按“高潮”的音量开场，再闪一下强调色 */
    goClimaxVolume();
    window.setTimeout(flashClimax, 260);
  }
  return true;
}

/* ------------------------------------------------------------ 导航事件 */
deck.addEventListener("click", (event) => {
  const stepBtn = event.target.closest("[data-step]");
  if (stepBtn) {
    event.preventDefault();
    if (stepBtn.disabled) return;
    slider.goTo(slider.index + Number(stepBtn.dataset.step));
    return;
  }
  if (event.target.closest("[data-open-hidden]")) {
    event.preventDefault();
    unlockHidden();
    return;
  }
  const goBtn = event.target.closest("[data-go]");
  if (goBtn) {
    event.preventDefault();
    slider.goTo(Number(goBtn.dataset.go));
    return;
  }
  /* 尾页的“谢谢大家”被连点三下 —— 隐藏环节的第二个入口 */
  if (
    !unlocked &&
    slider.index === LAST_PAGE &&
    event.target.closest(".thanks-title")
  ) {
    bumpThanksClicks();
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
  /* 尾页解锁词。放在最前面，键盘焦点落在滑杆上时也能被接住 */
  if (!unlocked && slider.index === LAST_PAGE) {
    const ch =
      typeof e.key === "string" && e.key.length === 1 ? e.key.toLowerCase() : "";
    if (/^[a-z]$/.test(ch)) {
      secretBuffer = (secretBuffer + ch).slice(-16);
      if (SECRET_WORDS.some((word) => secretBuffer.endsWith(word))) {
        e.preventDefault();
        secretBuffer = "";
        unlockHidden();
        return;
      }
    }
  }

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

/* 控制条里的上下翻页（在 fixed 控制条里，不在 deck 内，单独绑） */
document.querySelectorAll(".custom-controls [data-step]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.disabled) return;
    slider.goTo(slider.index + Number(btn.dataset.step));
  });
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
  markDuration(slider.index);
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
  slider.goTo(next, { autoplay: Boolean(pageOf(next).track) });
});

/* ------------------------------------------------------------ 首屏 */
document.body.dataset.page = "home";
document.body.dataset.volume = "duck";
buildNavDots();
refreshPager(0);
updateDockStates();
updateIndexUI(0);
setPlayIcon();

/* 支持 ?start=3 直接打开第 3 首（便于演示 / 截图），?page=thanks 直接看尾页，
   ?hidden=1 直接打开隐藏环节（只在演示时用，页面上没有任何入口提示） */
const params = new URLSearchParams(location.search);
const startParam = Number(params.get("start")) || 0;
let startPage = 0;
if (params.get("page") === "thanks") startPage = LAST_PAGE;
else if (startParam >= 1 && startParam <= TOTAL) startPage = startParam;

/* 等所有音频都缓存成 Blob 之后再初始化首屏，确保「先缓存、后播放」 */
window.__audioReady.then(() => {
  if (params.get("hidden") === "1") {
    unlockHidden({ jump: true, autoplay: false, silent: true });
  } else if (startPage > 0) {
    slides.forEach((s, i) => {
      s.dataset.active = i === startPage ? "true" : "false";
    });
    slider.index = startPage;
    deck.scrollTop = slides[startPage].offsetTop;
    updateIndexUI(startPage);
    enterPage(startPage, { autoplay: false });
  }
});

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
  HIDDEN_TRACK,
  jumpToClimax,
  duckForNarration,
  unlockHidden,
  get index() {
    return slider.index;
  },
  get volumeMode() {
    return volumeMode;
  },
  get unlocked() {
    return unlocked;
  }
};
