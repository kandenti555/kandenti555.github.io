"use strict";
/* ============================================================
   こねこリズム！試作（プロトタイプ）
   - キャラ・曲・背景・解放は全てデータ駆動（CHARACTERS / TRACKS / BGS / UNLOCKS に足すだけ）
   - ベース曲：ヨケルン 1minute BGM_TRACKS 2曲目「ドキドキスピード」(BPM152) のサントラMP3
   ============================================================ */

/* ---------- データ定義（ここに足せば増える） ---------- */
var CHARACTERS = [
  { id: "mia",    name: "ミア",     img: "assets/gal-mia.jpg",  face: "assets/face-mia.jpg",    bgFit: "cover", theme: { note: "#ff5ca8", edge: "#c2185b", hold: "#ff8fab", accent: "#ff4f92", icon: "★", label: "ピンク★" } },
  { id: "sora",   name: "ソラ",     img: "assets/gal-sora.jpg", face: "assets/face-sora.jpg",   bgFit: "cover", theme: { note: "#4fc3f7", edge: "#0277bd", hold: "#81d4fa", accent: "#29b6f6", icon: "◆", label: "水色◆" } },
  { id: "hina",   name: "ヒナ",     img: "assets/gal-hina.jpg", face: "assets/face-hina.jpg",   bgFit: "cover", theme: { note: "#4db6ac", edge: "#00695c", hold: "#80cbc4", accent: "#26a69a", icon: "♥", label: "ミント♥" } },
  { id: "koneko", name: "こねこ丸", img: "assets/koneko.png",   face: "assets/face-koneko.jpg", bgFit: "width", theme: { note: "#ffb74d", edge: "#e65100", hold: "#ffcc80", accent: "#fb8c00", icon: "🐾", label: "オレンジ🐾" } }
];
/* ---------- 頭上こねこ丸ダンス（fusion-test正統系統：キーポーズ＋タイミングチャート） ----------
   出典: ~/workspace/fusion-test/PIPELINE.md / build_v5.py の K_CYCLE（1サイクル24フレーム=2拍）
   セル: しゃがみ/ジャンプ/両手/左手/右手/原画 を同一性ゲート通過済みの透過PNGで使用 */
var DANCE_CELS = { orig: "assets/koneko.png", left: "assets/dance/koneko_left.png", right: "assets/dance/koneko_right.png", both: "assets/dance/koneko_both.png", jump: "assets/dance/koneko_jump.png", crouch: "assets/dance/koneko_crouch.png" };
var DANCE_HEIGHTS = { orig: 84, left: 84, right: 84, both: 84, jump: 94, crouch: 72 }; // build_v5の基準高さ520/580/450を表示サイズへ換算
var DANCE_CHART = [ ["crouch", 4, 10], ["jump", 2, -30], ["jump", 2, -52], ["both", 3, 2], ["left", 4, 0], ["both", 2, 0], ["right", 4, 0], ["orig", 3, 0] ];
var DANCE_SEQ = [];
DANCE_CHART.forEach(function (c) { for (var i = 0; i < c[1]; i++) DANCE_SEQ.push({ cel: c[0], dy: c[2] }); });
Object.keys(DANCE_CELS).forEach(function (k) { var im = new Image(); im.src = DANCE_CELS[k]; });
var TRACKS = [
  { id: "speed", name: "ドキドキスピード", file: "assets/bgm-speed.mp3", bpm: 152, dur: 54.03, unlockId: null },
  { id: "pop",   name: "キラキラポップ",   file: "assets/bgm-pop.mp3",   bpm: 112, dur: 54.93, unlockId: "music_pop" },
  { id: "chill", name: "まったりチル",     file: "assets/bgm-chill.mp3", bpm: 76,  dur: 54.03, unlockId: "music_chill" }
];
var BGS = [
  { id: "stage",   name: "ステージ", top: "#232350", mid: "#4a1a5e", bot: "#101028", unlockId: null },
  { id: "sunset",  name: "サンセット", top: "#3a1c5e", mid: "#b23a6e", bot: "#2a1030", unlockId: "bg_sunset" },
  { id: "star",    name: "星空",      top: "#050818", mid: "#12224d", bot: "#050818", unlockId: "bg_star" }
];
/* 解放しきい値は「全曲・全難易度のベストスコア最大値（共通）」で判定 */
var UNLOCKS = [
  { id: "bg_sunset",   type: "bg",        name: "はいけい「サンセット」",   threshold: 3000 },
  { id: "music_pop",   type: "music",     name: "きょく「キラキラポップ」", threshold: 8000 },
  { id: "wall_mia",    type: "wallpaper", name: "かべがみ「ミア」",         threshold: 13000, img: "assets/wall-mia.png" },
  { id: "bg_star",     type: "bg",        name: "はいけい「星空」",         threshold: 18000 },
  { id: "music_chill", type: "music",     name: "きょく「まったりチル」",   threshold: 24000 },
  { id: "wall_all",    type: "wallpaper", name: "かべがみ「みんな集合」",   threshold: 28000, img: "assets/wall-all.png" }
];
var DIFFS = [
  { id: "easy",   name: "やさしい",   beatP: 0.50, offP: 0.00, holdEvery: 16, holdLen: [4, 4], win: 0.170 },
  { id: "normal", name: "ふつう",     beatP: 0.72, offP: 0.16, holdEvery: 12, holdLen: [4, 6], win: 0.140 },
  { id: "hard",   name: "むずかしい", beatP: 0.88, offP: 0.34, holdEvery: 10, holdLen: [6, 8], win: 0.115 }
];
var SPEEDS = [
  { id: "slow",   name: "ゆっくり", fall: 3.4 },
  { id: "normal", name: "ふつう",   fall: 2.6 },
  { id: "fast",   name: "はやい",   fall: 1.9 }
];

/* ---------- セーブ ---------- */
var SAVE_KEY = "konekoRhythmProto_v1";
var save = { best: {}, settings: { char: "mia", track: "speed", diff: "normal", speed: "normal", bg: "stage" } };
try {
  var raw = localStorage.getItem(SAVE_KEY);
  if (raw) { var p = JSON.parse(raw); if (p.best) save.best = p.best; if (p.settings) Object.assign(save.settings, p.settings); }
} catch (e) {}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
function bestOverall() { var m = 0; Object.keys(save.best).forEach(function (k) { if (save.best[k] > m) m = save.best[k]; }); return m; }
function isUnlocked(unlockId) { if (!unlockId) return true; var u = UNLOCKS.find(function (x) { return x.id === unlockId; }); return u && bestOverall() >= u.threshold; }
function charById(id) { return CHARACTERS.find(function (c) { return c.id === id; }) || CHARACTERS[0]; }
function trackById(id) { return TRACKS.find(function (t) { return t.id === id; }) || TRACKS[0]; }
function diffById(id) { return DIFFS.find(function (d) { return d.id === id; }) || DIFFS[1]; }
function speedById(id) { return SPEEDS.find(function (s) { return s.id === id; }) || SPEEDS[1]; }
function bgById(id) { return BGS.find(function (b) { return b.id === id; }) || BGS[0]; }

/* ---------- 背景に溶けるキャラ（全面に薄く敷き、下端をグラデーションで消す） ---------- */
var bgCharCache = {};
function bgCharFor(ch) {
  if (bgCharCache[ch.id]) return bgCharCache[ch.id];
  var img = new Image();
  img.onload = function () {
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d");
    var sc = ch.bgFit === "width" ? W / img.width : Math.max(W / img.width, H / img.height);
    var dw = img.width * sc, dh = img.height * sc;
    var dx = (W - dw) / 2, dy = ch.bgFit === "width" ? 150 : (H - dh) / 2;
    g.drawImage(img, dx, dy, dw, dh);
    g.globalCompositeOperation = "destination-out";
    var fade = g.createLinearGradient(0, H * 0.52, 0, H * 0.94);
    fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = fade; g.fillRect(0, 0, W, H);
    var fadeTop = g.createLinearGradient(0, 0, 0, H * 0.10);
    fadeTop.addColorStop(0, "rgba(0,0,0,0.55)"); fadeTop.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fadeTop; g.fillRect(0, 0, W, H * 0.10);
    bgCharCache[ch.id] = c;
  };
  img.src = ch.img;
  return null;
}

/* ---------- 譜面生成（BPMグリッド＋シード固定で毎回同じ譜面） ---------- */
function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function genChart(track, diff) {
  var beat = 60 / track.bpm, startBeat = 4, endTime = track.dur - 2.0, OFFSET = 0.9;
  var R = rng(1234 + track.bpm * 7 + diff.id.length * 131 + track.id.length * 17);
  var notes = [], lane = R() < 0.5 ? 0 : 1, sameRun = 0, lastHoldEnd = -999;
  for (var step = 0; ; step++) {
    var bt = startBeat + step * 0.5, t = bt * beat;
    if (t > endTime) break;
    var p = t / track.dur, onBeat = step % 2 === 0;
    if (onBeat && bt - lastHoldEnd >= diff.holdEvery && bt > startBeat + 8 && R() < 0.75) {
      var lenBeats = diff.holdLen[0] + Math.floor(R() * (diff.holdLen[1] - diff.holdLen[0] + 1));
      if ((bt + lenBeats) * beat < endTime) {
        if (sameRun >= 3) { lane = 1 - lane; sameRun = 0; } else if (R() < 0.4) lane = 1 - lane;
        notes.push({ type: "hold", lane: lane, t: t + OFFSET, dur: lenBeats * beat, amp: 13 + R() * 15, cycles: 1.2 + R() * 1.1, phase: R() * 6.28, state: "wait", traced: 0, badTime: 0 });
        lastHoldEnd = bt + lenBeats; step += lenBeats * 2 - 1; continue;
      }
    }
    var prob = (onBeat ? diff.beatP : diff.offP) * (0.8 + 0.45 * p);
    if (R() < prob) {
      if (sameRun >= 3) { lane = 1 - lane; sameRun = 0; }
      else if (R() < 0.42) { lane = 1 - lane; sameRun = 0; } else sameRun++;
      notes.push({ type: "tap", lane: lane, t: t + OFFSET, state: "wait" });
    }
  }
  return notes;
}

/* ---------- 画面遷移 ---------- */
var views = ["title", "play", "result", "gallery"];
function show(name) { views.forEach(function (v) { document.getElementById("view-" + v).classList.toggle("active", v === name); }); }

/* ---------- タイトル画面 ---------- */
function renderTitle() {
  var cl = document.getElementById("char-list"); cl.innerHTML = "";
  CHARACTERS.forEach(function (c) {
    var d = document.createElement("div");
    d.className = "char-card" + (save.settings.char === c.id ? " sel" : "");
    d.innerHTML = '<img src="' + c.img + '" alt=""><div class="cname">' + c.name + '</div><div class="ctheme">' + c.theme.label + "</div>";
    d.onclick = function () { save.settings.char = c.id; persist(); renderTitle(); };
    cl.appendChild(d);
  });
  var tl = document.getElementById("track-list"); tl.innerHTML = "";
  TRACKS.forEach(function (t) {
    var un = isUnlocked(t.unlockId);
    var b = document.createElement("button");
    b.className = "track-btn" + (save.settings.track === t.id ? " sel" : "") + (un ? "" : " locked");
    b.innerHTML = "<span>🎵 " + t.name + "</span>" + (un ? "" : '<span class="lock-note">🔒 スコア' + UNLOCKS.find(function (u) { return u.id === t.unlockId; }).threshold.toLocaleString() + "で解放</span>");
    if (un) b.onclick = function () { save.settings.track = t.id; persist(); renderTitle(); };
    tl.appendChild(b);
  });
  segRender("diff-seg", DIFFS, save.settings.diff, function (id) { save.settings.diff = id; persist(); renderTitle(); });
  segRender("speed-seg", SPEEDS, save.settings.speed, function (id) { save.settings.speed = id; persist(); renderTitle(); });
  segRender("bg-seg", BGS.map(function (b) { return { id: b.id, name: b.name, locked: !isUnlocked(b.unlockId) }; }), save.settings.bg, function (id) { save.settings.bg = id; persist(); renderTitle(); });
  var bo = bestOverall();
  document.getElementById("best-line").textContent = bo > 0 ? "ベストスコア: " + bo.toLocaleString() : "まだ記録なし。あそんでみよう！";
}
function segRender(elId, items, selId, onPick) {
  var el = document.getElementById(elId); el.innerHTML = "";
  items.forEach(function (it) {
    var b = document.createElement("button");
    b.textContent = (it.locked ? "🔒" : "") + it.name;
    b.className = (selId === it.id ? "sel" : "") + (it.locked ? " locked" : "");
    if (!it.locked) b.onclick = function () { onPick(it.id); };
    el.appendChild(b);
  });
}

/* ---------- ギャラリー（解放・壁紙） ---------- */
function renderGallery() {
  var bo = bestOverall();
  document.getElementById("gallery-best").textContent = "ベストスコア: " + bo.toLocaleString() + "（全曲・全難易度の最大値で解放判定）";
  var ul = document.getElementById("unlock-list"); ul.innerHTML = "";
  UNLOCKS.forEach(function (u) {
    var got = bo >= u.threshold;
    var d = document.createElement("div");
    d.className = "unlock-item" + (got ? " got" : "");
    d.innerHTML = "<span>" + u.name + "</span><span class='st'>" + (got ? "✔ 解放ずみ" : "🔒 " + u.threshold.toLocaleString() + "点") + "</span>";
    ul.appendChild(d);
  });
  var wa = document.getElementById("wall-area"); wa.innerHTML = "";
  UNLOCKS.filter(function (u) { return u.type === "wallpaper"; }).forEach(function (u) {
    if (bo >= u.threshold) {
      var d = document.createElement("div"); d.className = "wall-card";
      d.innerHTML = '<img src="' + u.img + '" alt=""><br><a href="' + u.img + '" download>📥 ' + u.name + "を保存</a>";
      wa.appendChild(d);
    } else {
      var l = document.createElement("div"); l.className = "wall-locked";
      l.textContent = "🔒 " + u.name + "（スコア " + u.threshold.toLocaleString() + " で解放）";
      wa.appendChild(l);
    }
  });
}

/* ---------- プレイ ---------- */
var W = 390, H = 844, JUDGE_Y = 716;
var LANE = [ { l: 10, r: 140, cx: 75 }, { l: 250, r: 380, cx: 315 } ];
var NOTE_R = 30;
var cv = document.getElementById("cv"), ctx = cv.getContext("2d");
var audio = document.getElementById("bgm");
var G = null; // game state
var pointers = {}; // pointerId -> {x, y, down}
var curStage = "", curDanceFrame = -1, headDancerOn = true; // センター演出の状態

function laneOfX(x) { if (x < LANE[0].r + 5) return 0; if (x > LANE[1].l - 5) return 1; return -1; }
function toLogical(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener("pointerdown", function (e) { e.preventDefault(); var p = toLogical(e); pointers[e.pointerId] = { x: p.x, y: p.y, down: true }; onTapDown(p); });
cv.addEventListener("pointermove", function (e) { var p = toLogical(e); if (pointers[e.pointerId]) { pointers[e.pointerId].x = p.x; pointers[e.pointerId].y = p.y; } });
function ptrUp(e) { delete pointers[e.pointerId]; }
cv.addEventListener("pointerup", ptrUp); cv.addEventListener("pointercancel", ptrUp);

function holdX(note, tau) {
  var c = LANE[note.lane];
  var x = c.cx + note.amp * Math.sin(note.phase + (tau - note.t) / note.dur * note.cycles * Math.PI * 2);
  return Math.max(c.l + 26, Math.min(c.r - 26, x));
}
function nowT() { return G ? audio.currentTime : 0; }

function startGame() {
  var track = trackById(save.settings.track), diff = diffById(save.settings.diff), spd = speedById(save.settings.speed);
  var before = {};
  UNLOCKS.forEach(function (u) { before[u.id] = bestOverall() >= u.threshold; });
  G = { track: track, diff: diff, spd: spd, chart: genChart(track, diff), score: 0, combo: 0, maxCombo: 0,
        gauge: 55, streak: 0, counts: { perfect: 0, great: 0, good: 0, miss: 0 }, over: false, cleared: false,
        activeHold: null, before: before, startAt: Date.now(), judgeFx: [] };
  pointers = {};
  var ch = charById(save.settings.char);
  curStage = ""; curDanceFrame = -1; headDancerOn = ch.id !== "koneko";
  var fw = document.getElementById("face-wrap");
  fw.className = "st-mid"; fw.style.transform = "translateX(-50%)";
  document.getElementById("face-img").src = ch.face;
  document.getElementById("head-dancer").style.display = headDancerOn ? "flex" : "none";
  document.getElementById("head-prop").classList.toggle("hidden", headDancerOn); // こねこ丸選択時は頭上ダンサー無し→リボンの小物
  if (headDancerOn) { var hd = document.getElementById("head-dancer-img"); hd.src = DANCE_CELS.orig; hd.style.height = DANCE_HEIGHTS.orig + "px"; }
  bgCharFor(ch);
  var minis = document.getElementById("dancer-minis"); minis.innerHTML = "";
  CHARACTERS.filter(function (c) { return c.id !== ch.id; }).forEach(function (c) {
    var d = document.createElement("div"); d.className = "mini"; d.innerHTML = '<img src="' + c.img + '" alt="">'; minis.appendChild(d);
  });
  document.getElementById("over-overlay").classList.add("hidden");
  audio.src = track.file; audio.currentTime = 0;
  show("play");
  audio.play().catch(function () {});
  requestAnimationFrame(loop);
}
audio.addEventListener("ended", function () { if (G && !G.over) finishGame(true); });

function judgeOf(dt, win) { var a = Math.abs(dt); if (a <= win * 0.4) return "perfect"; if (a <= win * 0.7) return "great"; if (a <= win) return "good"; return null; }
function addJudge(kind, x, y) {
  var pts = { perfect: 300, great: 200, good: 100 }[kind] || 0;
  G.score += pts; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.streak = 0;
  G.counts[kind]++;
  G.gauge = Math.min(100, G.gauge + (kind === "perfect" ? 1.6 : kind === "great" ? 1.3 : 1.0));
  G.judgeFx.push({ text: kind.toUpperCase(), x: x, y: y, at: performance.now(), color: kind === "perfect" ? "#ffd23f" : kind === "great" ? "#7CFC00" : "#4fc3f7" });
}
function addMiss(x, y) {
  G.combo = 0; G.streak++; G.counts.miss++;
  G.gauge -= 6 + Math.min(6, (G.streak - 1) * 1.5);
  G.judgeFx.push({ text: "MISS", x: x, y: y, at: performance.now(), color: "#ff5252" });
  if (G.gauge <= 0) { G.gauge = 0; gameOver(); }
}
function onTapDown(p) {
  if (!G || G.over) return;
  var lane = laneOfX(p.x); if (lane < 0) return;
  var t = nowT(), win = G.diff.win, best = null, bestDt = 1e9;
  G.chart.forEach(function (n) {
    if (n.state !== "wait") return;
    var dt = t - n.t;
    if (n.type === "tap" && n.lane === lane && Math.abs(dt) <= win && Math.abs(dt) < bestDt) { best = n; bestDt = Math.abs(dt); }
    if (n.type === "hold" && n.lane === lane && Math.abs(dt) <= win && !G.activeHold) {
      var hx = holdX(n, n.t);
      if (Math.abs(p.x - hx) <= 78 && Math.abs(dt) < bestDt) { best = n; bestDt = Math.abs(dt); }
    }
  });
  if (!best) return;
  if (best.type === "tap") { best.state = "hit"; addJudge(judgeOf(bestDt === 0 ? 0 : t - best.t, win), LANE[lane].cx, JUDGE_Y - 60); }
  else { best.state = "holding"; G.activeHold = best; addJudge(judgeOf(t - best.t, win), LANE[lane].cx, JUDGE_Y - 60); }
}
function updateHolds(t) {
  // 未開始ホールドの自動つかみ（指を置いたまま頭が来た場合）
  G.chart.forEach(function (n) {
    if (n.type !== "hold" || n.state !== "wait" || G.activeHold) return;
    if (Math.abs(t - n.t) <= G.diff.win) {
      for (var id in pointers) { var p = pointers[id]; if (p.down && Math.hypot(p.x - holdX(n, t), p.y - JUDGE_Y) <= 74) { n.state = "holding"; G.activeHold = n; addJudge("good", LANE[n.lane].cx, JUDGE_Y - 60); break; } }
    }
  });
  var h = G.activeHold; if (!h) return;
  var target = { x: holdX(h, t), y: JUDGE_Y };
  var ok = false;
  for (var id in pointers) { var p = pointers[id]; if (p.down && Math.hypot(p.x - target.x, p.y - target.y) <= 64) { ok = true; break; } }
  if (t >= h.t && t <= h.t + h.dur) {
    if (ok) {
      var prev = h.traced; h.traced += 1 / 60;
      if (Math.floor(h.traced / 0.25) > Math.floor(prev / 0.25)) { G.score += 40; G.gauge = Math.min(100, G.gauge + 0.5); }
      h.badTime = 0;
    } else {
      h.badTime += 1 / 60;
      if (h.badTime > 0.35) { h.state = "broken"; G.activeHold = null; addMiss(target.x, JUDGE_Y - 60); return; }
    }
  }
  if (t > h.t + h.dur) { h.state = "done"; G.activeHold = null; G.score += 200; G.gauge = Math.min(100, G.gauge + 2); G.judgeFx.push({ text: "HOLD OK!", x: target.x, y: JUDGE_Y - 90, at: performance.now(), color: "#ffd23f" }); }
}
function updateMisses(t) {
  G.chart.forEach(function (n) {
    if (n.state === "wait" && t - n.t > G.diff.win) { n.state = "missed"; addMiss(LANE[n.lane].cx, JUDGE_Y - 60); }
  });
}
function gameOver() {
  if (!G || G.over) return; G.over = true;
  audio.pause();
  document.getElementById("over-overlay").classList.remove("hidden");
  setTimeout(function () { finishGame(false); }, 1500);
}
function finishGame(cleared) {
  if (!G) return;
  G.cleared = cleared; var g = G; G = null;
  audio.pause();
  var fw = document.getElementById("face-wrap");
  fw.className = "st-mid"; fw.style.transform = "translateX(-50%)"; curStage = ""; curDanceFrame = -1;
  var key = g.track.id + "_" + g.diff.id;
  var prevBest = save.best[key] || 0, isNew = g.score > prevBest;
  if (isNew) save.best[key] = g.score;
  var newUnlocks = UNLOCKS.filter(function (u) { return !g.before[u.id] && bestOverall() >= u.threshold; });
  persist();
  document.getElementById("result-title").textContent = cleared ? "🎉 クリア！" : "🪫 でんち切れ…";
  var c = g.counts;
  document.getElementById("result-body").innerHTML =
    '<div>スコア <span class="rscore">' + g.score.toLocaleString() + "</span>" + (isNew ? ' <span class="new-unlock">NEW RECORD!</span>' : "") + "</div>" +
    "<div>最大コンボ: " + g.maxCombo + "</div>" +
    "<div>PERFECT " + c.perfect + " / GREAT " + c.great + " / GOOD " + c.good + " / MISS " + c.miss + "</div>" +
    "<div>曲: " + g.track.name + "（" + g.diff.name + "）</div>" +
    (newUnlocks.length ? '<div class="new-unlock">🔓 解放！ ' + newUnlocks.map(function (u) { return u.name; }).join("、") + "</div>" : "") +
    "<div>ベストスコア: " + bestOverall().toLocaleString() + "</div>";
  show("result");
}

/* ---------- 描画 ---------- */
function loop() {
  if (!G) return;
  var t = nowT();
  if (!G.over) { updateHolds(t); updateMisses(t); }
  draw(t);
  updateHud();
  updateStage(t);
  if (G) requestAnimationFrame(loop);
}
function updateHud() {
  document.getElementById("gauge-fill").style.width = G.gauge + "%";
  document.getElementById("hud-score").textContent = G.score.toLocaleString();
  document.getElementById("hud-combo").textContent = G.combo >= 2 ? G.combo + " コンボ" : "";
}
/* 表情ステージ定義（テンションゲージ連動）:
   high >=70 ノリノリ（キラキラ＋音符、明るく彩度UP、揺れ大きめ）
   mid 40-70 ふつう（穏やかな揺れ）
   low 15-40 焦り（汗マーク、彩度DOWN、小刻みな震え）
   danger <15 電池切れ気味（グレー寄り＋暗く、うなだれ、🪫点滅、汗）
   over ゲームオーバー（完全グレー、ダンス停止） */
function stageOf(g) { return g >= 70 ? "high" : g >= 40 ? "mid" : g >= 15 ? "low" : "danger"; }
function updateStage(t) {
  var st = G.over ? "over" : stageOf(G.gauge);
  var fw = document.getElementById("face-wrap");
  if (st !== curStage) { curStage = st; fw.className = "st-" + st; }
  var beat = 60 / G.track.bpm, cyc = beat * 2; // ダンス・揺れの周期 = 2拍（チャートのサイクル長と一致）
  var ph = (t % cyc) / cyc;
  var amp = st === "high" ? 1.5 : st === "mid" ? 1.0 : st === "low" ? 0.55 : 0.3;
  var rot = Math.sin(ph * Math.PI * 2) * 1.7 * amp;
  var bnc = Math.abs(Math.sin(ph * Math.PI * 2)) * (st === "high" ? 5 : 3) * amp;
  var jit = st === "low" ? Math.sin(t * 31) * 0.9 : 0; // 焦りの小刻みな震え
  var droop = st === "danger" ? 7 : st === "over" ? 9 : 0; // うなだれ
  if (st === "danger") rot += 2.5; else if (st === "over") rot += 4;
  fw.style.transform = "translateX(-50%) translateY(" + (droop - bnc).toFixed(1) + "px) rotate(" + (rot + jit).toFixed(2) + "deg)";
  // 頭上こねこ丸ダンス：タイミングチャートをBGMの2拍サイクルに同期して再生（ゲームオーバーで停止）
  if (headDancerOn && !G.over) {
    var fi = Math.floor(ph * 24) % 24;
    if (fi !== curDanceFrame) {
      curDanceFrame = fi;
      var fr = DANCE_SEQ[fi];
      var im = document.getElementById("head-dancer-img");
      if (im.getAttribute("src") !== DANCE_CELS[fr.cel]) im.src = DANCE_CELS[fr.cel];
      im.style.height = DANCE_HEIGHTS[fr.cel] + "px";
      document.getElementById("head-dancer").style.transform = "translateX(-50%) translateY(" + (fr.dy * 0.165).toFixed(1) + "px)";
    }
  }
  var minis = document.querySelectorAll("#dancer-minis .mini");
  minis.forEach(function (m, i) { m.style.transform = "translateY(" + (-Math.abs(Math.sin(ph * Math.PI * 2 + i * 0.9)) * 3.2).toFixed(1) + "px)"; });
}
function draw(t) {
  var bg = bgById(save.settings.bg), th = charById(save.settings.char).theme;
  var gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, bg.top); gr.addColorStop(0.55, bg.mid); gr.addColorStop(1, bg.bot);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // 選択キャラを背景に溶け込ませる（薄く全面に敷き、下端は消える）
  var bgc = bgCharFor(charById(save.settings.char));
  if (bgc) { ctx.globalAlpha = 0.34; ctx.drawImage(bgc, 0, 0); ctx.globalAlpha = 1; }
  if (bg.id === "star") { ctx.fillStyle = "rgba(255,255,255,.75)"; for (var i = 0; i < 40; i++) { var sx = (i * 97.3) % W, sy = (i * 57.7) % H; ctx.fillRect(sx, sy, 2, 2); } }
  // レーン
  LANE.forEach(function (L) {
    ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fillRect(L.l, 0, L.r - L.l, H);
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2; ctx.strokeRect(L.l, -2, L.r - L.l, H + 4);
  });
  // センター帯（顔が主役なので、ごく薄い区切りだけ残す）
  ctx.fillStyle = "rgba(0,0,0,.14)"; ctx.fillRect(146, 0, 98, H);
  // 判定ライン
  ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fillRect(0, JUDGE_Y - 3, W, 6);
  LANE.forEach(function (L) {
    ctx.beginPath(); ctx.arc(L.cx, JUDGE_Y, NOTE_R + 5, 0, 6.29); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 4; ctx.stroke();
  });
  var fall = G.spd.fall;
  function yOf(hitT) { return JUDGE_Y - (hitT - t) / fall * (JUDGE_Y + 80); }
  // ホールド（下に描く）
  G.chart.forEach(function (n) {
    if (n.type !== "hold" || n.state === "hit" || n.state === "missed" || n.state === "done") return;
    if (n.t - t > fall + n.dur) return;
    var pts = [];
    for (var tau = n.t; tau <= n.t + n.dur; tau += 0.03) pts.push({ x: holdX(n, tau), y: yOf(tau) });
    pts.push({ x: holdX(n, n.t + n.dur), y: yOf(n.t + n.dur) });
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath(); pts.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = n.state === "broken" ? "rgba(150,150,150,.5)" : th.hold; ctx.globalAlpha = n.state === "holding" ? 0.95 : 0.75; ctx.lineWidth = 27; ctx.stroke();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha = 1;
    drawNoteHead(holdX(n, n.t), yOf(n.t), th, n.state === "holding");
  });
  // タップ
  G.chart.forEach(function (n) {
    if (n.type !== "tap" || n.state !== "wait") return;
    if (n.t - t > fall) return;
    drawNoteHead(LANE[n.lane].cx, yOf(n.t), th, false);
  });
  // 判定エフェクト
  var nowMs = performance.now();
  G.judgeFx = G.judgeFx.filter(function (f) { return nowMs - f.at < 650; });
  G.judgeFx.forEach(function (f) {
    var a = 1 - (nowMs - f.at) / 650;
    ctx.globalAlpha = a; ctx.fillStyle = f.color; ctx.font = "bold 25px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(f.text, f.x, f.y - (nowMs - f.at) / 22); ctx.globalAlpha = 1;
  });
}
function drawNoteHead(x, y, th, active) {
  if (y < -50 || y > H + 50) return;
  ctx.beginPath(); ctx.arc(x, y, NOTE_R, 0, 6.29);
  ctx.fillStyle = th.note; ctx.fill();
  ctx.lineWidth = active ? 7 : 5; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, NOTE_R - 6, 0, 6.29); ctx.strokeStyle = th.edge; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 21px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(th.icon, x, y + 1); ctx.textBaseline = "alphabetic";
}

/* ---------- ボタン ---------- */
document.getElementById("btn-start").onclick = startGame;
document.getElementById("btn-retry").onclick = startGame;
document.getElementById("btn-home").onclick = function () { renderTitle(); show("title"); };
document.getElementById("btn-gallery").onclick = function () { renderGallery(); show("gallery"); };
document.getElementById("btn-gallery-back").onclick = function () { renderTitle(); show("title"); };
renderTitle();

/* ---------- テスト用デバッグAPI（Puppeteer検証用） ---------- */
window.__rhythm = {
  state: function () { return G ? { score: G.score, combo: G.combo, gauge: G.gauge, over: G.over, counts: G.counts, chartLen: G.chart.length, fall: G.spd.fall, win: G.diff.win, activeHold: !!G.activeHold, holdsDone: G.chart.filter(function (n) { return n.type === "hold" && n.state === "done"; }).length, holdsBroken: G.chart.filter(function (n) { return n.type === "hold" && n.state === "broken"; }).length } : null; },
  notes: function () { return G ? G.chart.filter(function (n) { return n.state === "wait" || n.state === "holding"; }).slice(0, 6).map(function (n) { return { type: n.type, lane: n.lane, t: n.t, dur: n.dur || 0, state: n.state }; }) : []; },
  holdTarget: function () { var h = G && G.activeHold; return h ? { x: holdX(h, nowT()), y: JUDGE_Y } : null; },
  time: function () { return nowT(); },
  theme: function () { return charById(save.settings.char).theme; },
  faceStage: function () { return curStage; },
  danceFrame: function () { return curDanceFrame; },
  danceCel: function () { return curDanceFrame >= 0 ? DANCE_SEQ[curDanceFrame].cel : null; },
  headDancerOn: function () { return headDancerOn; },
  start: startGame,
  setGauge: function (v) { if (G) G.gauge = v; },
  settings: function () { return save.settings; },
  best: function () { return bestOverall(); }
};
