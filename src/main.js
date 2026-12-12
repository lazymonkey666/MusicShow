import {
  BackgroundRender,
  MeshGradientRenderer,
  DomLyricPlayer,
} from "@applemusic-like-lyrics/core";
// 用自带的纯 JS 解析器，不用 wasm 版（中文路径下 Vite 预打包会把它弄坏）
import { parseLrc } from "./lrc.js";
import "@applemusic-like-lyrics/core/style.css";

/**
 * 初始化播放器：每一页的 #player 里各建一份背景 + 歌词组件。
 * 必须在幻灯片 DOM 生成之后调用。
 *
 * 隐藏页是解锁后才插入 DOM 的，所以额外暴露 createStage(host)，
 * 由 slides.js 在解锁时为新的一页补一份背景 + 歌词组件
 * （audio 的事件监听统一按 players 数组分发，新舞台会自动接上）。
 */
export function initPlayer() {
  const players = [];
  const audio = document.getElementById("audio");
  window.isAudioPlaying = false; // 暴露给 Playwright

  /**
   * 给一个 #player 容器装上背景画布与歌词播放器。
   * @param {HTMLElement} host
   */
  function createStage(host) {
    const background = BackgroundRender.new(MeshGradientRenderer);
    const lyricPlayer = new DomLyricPlayer();
    host.appendChild(background.getElement());
    host.appendChild(lyricPlayer.getElement());

    lyricPlayer.setCurrentTime(audio.currentTime * 1000, true);
    if (!audio.paused) {
      lyricPlayer.resume();
      background.resume();
    }

    const stage = { background, lyricPlayer, host };
    players.push(stage);
    return stage;
  }

  Array.from(document.querySelectorAll("#player")).forEach(createStage);

  /* ---------------- 歌词 ---------------- */
  let lyricToken = 0;

  async function loadLyric(lrcUrl) {
    const token = ++lyricToken;
    try {
      let lines = [];
      if (lrcUrl) {
        const res = await fetch(lrcUrl);
        const text = await res.text();
        lines = parseLrc(text);
      }
      if (token !== lyricToken) return; // 期间又切歌了，丢弃这次结果
      players.forEach(({ lyricPlayer, host }) => {
        host.classList.toggle("no-lyrics", lines.length === 0);
        lyricPlayer.setLyricLines(lines, 0);
        lyricPlayer.setCurrentTime(audio.currentTime * 1000, true);
      });
    } catch (err) {
      console.error("[错误] 歌词加载失败：", err);
    }
  }

  function setAlbum(src) {
    return Promise.all(
      players.map(({ background }) =>
        Promise.resolve(background.setAlbum(src)).catch(() => {})
      )
    );
  }

  /* ---------------- 音频联动 ---------------- */
  audio.addEventListener("play", () => {
    window.isAudioPlaying = true;
    players.forEach(({ background, lyricPlayer }) => {
      lyricPlayer.resume();
      background.resume();
    });
  });
  audio.addEventListener("pause", () => {
    window.isAudioPlaying = false;
    players.forEach(({ background, lyricPlayer }) => {
      lyricPlayer.pause();
      background.pause();
    });
  });
  audio.addEventListener("ended", () => {
    window.isAudioPlaying = false;
  });
  audio.addEventListener("seeked", () => {
    const ms = audio.currentTime * 1000;
    players.forEach(({ lyricPlayer }) => lyricPlayer.setCurrentTime(ms, true));
  });

  /* ---------------- 帧循环 ---------------- */
  let lastTime = -1;
  function tick(time) {
    const dt = lastTime < 0 ? 0 : time - lastTime;
    lastTime = time;
    const ms = audio.currentTime * 1000;
    players.forEach(({ lyricPlayer }) => {
      if (!audio.paused) lyricPlayer.setCurrentTime(ms);
      lyricPlayer.update(dt);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      players.forEach(({ background }) => background.pause());
    } else if (!audio.paused) {
      players.forEach(({ background }) => background.resume());
    }
  });

  return { players, audio, loadLyric, setAlbum, createStage };
}
