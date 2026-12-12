/**
 * 纯 JS 的 LRC 解析器（不依赖 wasm）。
 *
 * 为什么不用 @applemusic-like-lyrics/lyric 的 parseLrc：
 * 它是 wasm-bindgen 产物，内部 `import * as wasm from "./*.wasm"`，
 * 而 Vite 预打包会把它解析成绝对路径导入；本项目路径里含中文
 * （...\1\考试用网页\...），该路径在预打包产物里被转成乱码，
 * 导致 wasm 实例拿不到，整个模块在 import 阶段直接抛异常 →
 * slides.js 一行都执行不到，页面全黑只留控制条。
 *
 * 因此这里自己解析，输出结构与 AMLL 的 LyricLine 完全一致：
 *   { words, translatedLyric, romanLyric, startTime, endTime, isBG, isDuet }
 * 普通 LRC（只有行级时间戳）按 AMLL 自己的约定：整行作为唯一一个 word，
 * 其起止时间等于整行的起止时间，由歌词播放器负责逐字点亮。
 */

/** 单个时间标签：[mm:ss.xx] / [mm:ss:xx] / [mm:ss] / [hh:mm:ss.xx] */
const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
/** 逐字时间标签：<mm:ss.xx> */
const WORD_TAG = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g;

function toMs(min, sec, frac) {
  let ms = Number(min) * 60_000 + Number(sec) * 1000;
  if (frac != null && frac !== "") {
    // 两位=百分秒，三位=毫秒
    ms += frac.length === 3 ? Number(frac) : Number(frac.padEnd(2, "0")) * 10;
  }
  return ms;
}

/** 把一行（可能含 <mm:ss.xx> 逐字时间）拆成 AMLL 的 words */
function splitInlineWords(text, lineStart, lineEnd) {
  const marks = [];
  let m;
  WORD_TAG.lastIndex = 0;
  while ((m = WORD_TAG.exec(text))) {
    marks.push({ index: m.index, endIndex: m.index + m[0].length, time: toMs(m[1], m[2], m[3]) });
  }
  WORD_TAG.lastIndex = 0;

  if (marks.length === 0) {
    // 普通 LRC：整行一个 word，起止时间等于整行，由播放器逐字点亮
    return [{ word: text, startTime: lineStart, endTime: lineEnd }];
  }

  // 增强型 LRC：每个 <时间> 之后到下个标签之前算一个词
  const words = [];
  for (let i = 0; i < marks.length; i++) {
    const from = marks[i].endIndex;
    const to = i + 1 < marks.length ? marks[i + 1].index : text.length;
    const piece = text.slice(from, to);
    if (!piece) continue;
    const wordStart = marks[i].time;
    const wordEnd = i + 1 < marks.length ? marks[i + 1].time : lineEnd;
    words.push({ word: piece, startTime: wordStart, endTime: Math.max(wordStart, wordEnd) });
  }
  return words.length > 0 ? words : [{ word: text, startTime: lineStart, endTime: lineEnd }];
}

/**
 * @param {string} src LRC 文本
 * @returns {import("@applemusic-like-lyrics/core").LyricLine[]}
 */
export function parseLrc(src) {
  if (!src || typeof src !== "string") return [];

  const rawLines = src.replace(/\r\n?/g, "\n").split("\n");
  const collected = []; // { time, text }
  let offset = 0;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    // [offset:+500] 之类
    const offsetMatch = /^\[offset:\s*([+-]?\d+)\s*\]$/i.exec(line);
    if (offsetMatch) {
      offset = Number(offsetMatch[1]);
      continue;
    }

    TIME_TAG.lastIndex = 0;
    const times = [];
    let m;
    while ((m = TIME_TAG.exec(line))) times.push(toMs(m[1], m[2], m[3]));
    if (times.length === 0) continue; // [ti:]/[ar:] 等元信息，跳过

    const text = line.replace(TIME_TAG, "").trim();
    if (!text) continue; // 空行会把句间留白撑得很怪，直接丢掉

    for (const t of times) collected.push({ time: t, text });
  }

  if (collected.length === 0) return [];

  // 稳定排序：按时间，同一时间保持原顺序
  collected.sort((a, b) => a.time - b.time || 0);

  // 去重（同一个时间戳重复出现时只留第一条）
  const unique = [];
  for (const item of collected) {
    const last = unique[unique.length - 1];
    if (last && last.time === item.time && last.text === item.text) continue;
    unique.push(item);
  }

  return unique.map((item, i) => {
    const startTime = Math.max(0, item.time + offset);
    const next = unique[i + 1];
    let endTime;
    if (next) {
      endTime = Math.max(startTime + 300, next.time + offset);
    } else {
      endTime = startTime + 5200; // 最后一行给 5.2s 的收尾
    }
    // 单行最长 8s，避免大段纯器乐间奏里歌词被拉得极慢
    endTime = Math.min(endTime, startTime + 8000);

    return {
      words: splitInlineWords(item.text, startTime, endTime),
      translatedLyric: "",
      romanLyric: "",
      startTime,
      endTime,
      isBG: false,
      isDuet: false,
    };
  });
}
