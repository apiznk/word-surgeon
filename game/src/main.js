// WORD SURGEON: you are the surgeon in a word hospital.
// Operate on the patient word with Scalpel, Transplant and Stitch until
// it becomes the cure word, before the heart monitor flatlines.
// Every operation must leave a real English word. Cure 8 patients to win.

import { isWord, shortestPath } from "./words.js";
import { LEVELS } from "./levels.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const TEST_MODE = params.get("selftest") === "1";

const state = {
  screen: "start", // start | play | win | lose
  levelIndex: 0,
  word: "",
  history: [],
  ops: 0,
  par: 0,
  score: 0,
  cured: 0,
  streak: 0,
  strikes: 0,
  timeLeft: 0,
  timeTotal: 0,
  tool: "scalpel",
  selectedTile: -1,
  selectedGap: -1,
  log: [],
  timerId: null,
  advanceId: null,
  curedFlash: false,
};

const TOOL_HINTS = {
  scalpel: "SCALPEL: click a letter to cut it out. PLANT \u2192 PLAT.",
  transplant: "TRANSPLANT: click a letter, then pick its replacement. CAR \u2192 CAT.",
  stitch: "STITCH: click a gap between letters, then pick a letter. SIN \u2192 SING.",
};

// ---------- level flow ----------

function level() {
  return LEVELS[state.levelIndex];
}

function startShift() {
  state.score = 0;
  state.cured = 0;
  state.streak = 0;
  state.strikes = 0;
  state.levelIndex = 0;
  state.screen = "play";
  hideOverlay();
  startLevel(0);
}

function startLevel(index) {
  state.levelIndex = index;
  const lv = level();
  state.word = lv.patient;
  state.history = [];
  state.ops = 0;
  state.timeTotal = lv.time;
  state.timeLeft = lv.time;
  state.selectedTile = -1;
  state.selectedGap = -1;
  state.curedFlash = false;
  state.log = [];
  const path = shortestPath(lv.patient, lv.cure);
  state.par = path ? path.length - 1 : lv.chain.length - 1;
  $("patient-no").textContent = `PATIENT ${index + 1} OF ${LEVELS.length} \u2014 ${lv.name.toUpperCase()}`;
  $("ailment").textContent = `Ailment: ${lv.ailment}`;
  $("patient-word").textContent = lv.patient;
  $("cure-word").textContent = lv.cure;
  logLine(`${lv.name} arrives: ${lv.patient} must become ${lv.cure}.`, "");
  showMessage(TOOL_HINTS[state.tool], "");
  startTimer();
  renderAll();
}

function nextLevel() {
  stopTimer();
  if (state.levelIndex + 1 >= LEVELS.length) {
    endShift(true);
  } else {
    startLevel(state.levelIndex + 1);
  }
}

function losePatient(reason) {
  stopTimer();
  state.strikes += 1;
  state.streak = 0;
  logLine(`${level().name} was lost: ${reason}.`, "bad");
  if (state.strikes >= 3) {
    endShift(false);
  } else {
    showMessage(`\u274c ${level().name} flatlined. Strike ${state.strikes} of 3. Next patient!`, "bad");
    const advance = () => nextLevel();
    if (TEST_MODE) advance();
    else state.advanceId = setTimeout(advance, 1600);
  }
  renderAll();
}

function endShift(won) {
  stopTimer();
  state.screen = won ? "win" : "lose";
  const card = $("overlay-card");
  card.className = "overlay-card" + (won ? "" : " lose");
  if (won) {
    const totalPar = LEVELS.reduce((sum, lv) => {
      const path = shortestPath(lv.patient, lv.cure);
      return sum + (path ? path.length - 1 : lv.chain.length - 1);
    }, 0);
    card.innerHTML = `
      <h2>\u2705 SHIFT COMPLETE!</h2>
      <p>All 8 patients cured. The word hospital survives another day, thanks to you, Doctor.</p>
      <p class="big-score">${state.score} points</p>
      <p>Patients cured: 8 of 8 &nbsp;|&nbsp; Strikes: ${state.strikes} &nbsp;|&nbsp; Best streak: ${state.streak}</p>
      <p>Par for the whole shift was ${totalPar} operations. Fewer operations, bigger bonus.</p>
      <button type="button" id="again">PLAY ANOTHER SHIFT</button>`;
  } else {
    card.innerHTML = `
      <h2>\u274c THE SHIFT IS OVER</h2>
      <p>Three patients flatlined on your watch. The hospital board is not pleased, Doctor.</p>
      <p class="big-score lose">${state.score} points</p>
      <p>Patients cured: ${state.cured} of 8 &nbsp;|&nbsp; Strikes: 3 of 3</p>
      <p>Tip: every operation must leave a real word. Use HINT (H) when a patient stalls you.</p>
      <button type="button" id="again">TRY ANOTHER SHIFT</button>`;
  }
  $("overlay").classList.add("show");
  $("again").addEventListener("click", startShift);
  renderAll();
}

// ---------- timer ----------

function startTimer() {
  stopTimer();
  state.timerId = setInterval(() => {
    state.timeLeft = Math.max(0, state.timeLeft - 0.1);
    renderTimer();
    if (state.timeLeft <= 0) {
      losePatient("the monitor flatlined");
    }
  }, 100);
}

function stopTimer() {
  if (state.timerId !== null) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

// ---------- operations ----------

function toolNameFor(from, to) {
  if (to.length < from.length) return "SCALPEL";
  if (to.length > from.length) return "STITCH";
  return "TRANSPLANT";
}

function doOperation(nextWord) {
  const from = state.word;
  if (nextWord === from) return false;
  if (!isWord(nextWord)) {
    state.timeLeft = Math.max(0, state.timeLeft - 3);
    showMessage(`\u274c ${nextWord} is not a word. The patient winces. \u22123 seconds.`, "bad");
    logLine(`${toolNameFor(from, nextWord)}: ${from} \u2192 ${nextWord} \u2014 not a word!`, "bad");
    flashTiles(false);
    renderAll();
    return false;
  }
  state.history.push(from);
  state.word = nextWord;
  state.ops += 1;
  state.score += 5;
  state.selectedTile = -1;
  state.selectedGap = -1;
  const tool = toolNameFor(from, nextWord);
  showMessage(`\u2705 ${tool}: ${from} \u2192 ${nextWord} \u2014 a real word!`, "good");
  logLine(`${tool}: ${from} \u2192 ${nextWord}`, "good");
  flashTiles(true);
  if (nextWord === level().cure) {
    curePatient();
  }
  renderAll();
  return true;
}

function curePatient() {
  stopTimer();
  state.cured += 1;
  state.streak += 1;
  const timeBonus = 5 * Math.ceil(state.timeLeft);
  const parBonus = state.ops <= state.par ? 50 : 0;
  const streakBonus = 10 * (state.streak - 1);
  const gained = 100 + timeBonus + parBonus + streakBonus;
  state.score += gained;
  state.curedFlash = true;
  showMessage(`\u2764\uFE0F PATIENT CURED! ${level().name} is ${level().cure}. +${gained} points${parBonus ? " (par bonus +50)" : ""}.`, "good");
  logLine(`CURED in ${state.ops} ops (par ${state.par}): +${gained} points.`, "good");
  renderAll();
  const advance = () => nextLevel();
  if (TEST_MODE) advance();
  else state.advanceId = setTimeout(advance, 1800);
}

function undo() {
  if (state.history.length === 0) return;
  state.word = state.history.pop();
  state.ops = Math.max(0, state.ops - 1);
  state.selectedTile = -1;
  state.selectedGap = -1;
  showMessage(`Undone. Back to ${state.word}.`, "");
  logLine(`Undo: back to ${state.word}.`, "");
  renderAll();
}

function hint() {
  if (state.score < 15) {
    showMessage("Not enough points for a hint (needs 15).", "bad");
    return;
  }
  const path = shortestPath(state.word, level().cure);
  if (!path || path.length < 2) {
    showMessage("No hint available for this patient.", "bad");
    return;
  }
  state.score -= 15;
  const next = path[1];
  const tool = toolNameFor(state.word, next);
  showMessage(`\uD83D\uDCA1 Hint (\u221215): try ${tool} to reach ${next}. ${path.length - 2} more after that.`, "");
  logLine(`Hint: ${state.word} \u2192 ${next} (${tool}).`, "");
  renderAll();
}

function discharge() {
  losePatient("discharged against medical advice");
}

// ---------- input: mouse + keyboard ----------

function pickTool(tool) {
  state.tool = tool;
  state.selectedTile = -1;
  state.selectedGap = -1;
  showMessage(TOOL_HINTS[tool], "");
  renderAll();
}

function clickTile(index) {
  if (state.screen !== "play" || state.curedFlash) return;
  if (state.tool === "scalpel") {
    if (state.word.length <= 2) {
      showMessage("Too short to cut: the word would stop being a word.", "bad");
      return;
    }
    doOperation(state.word.slice(0, index) + state.word.slice(index + 1));
  } else if (state.tool === "transplant") {
    state.selectedTile = index;
    state.selectedGap = -1;
    showMessage(`Letter ${state.word[index]} selected. Pick a replacement letter below, or type one.`, "");
    renderAll();
  } else {
    state.selectedGap = -1;
    state.selectedTile = index;
    showMessage(`Letter ${state.word[index]} selected. STITCH needs a gap: click a + between letters.`, "");
    renderAll();
  }
}

function clickGap(index) {
  if (state.screen !== "play" || state.curedFlash) return;
  if (state.tool !== "stitch") {
    showMessage("Gaps are for STITCH (3). Pick STITCH, then click a gap.", "bad");
    return;
  }
  state.selectedGap = index;
  state.selectedTile = -1;
  showMessage(`Gap ${index + 1} of ${state.word.length + 1} selected. Pick a letter to stitch in.`, "");
  renderAll();
}

function pickLetter(letter) {
  if (state.screen !== "play" || state.curedFlash) return;
  if (state.tool === "transplant" && state.selectedTile >= 0) {
    const i = state.selectedTile;
    if (letter === state.word[i]) {
      showMessage("That is the same letter. Pick a different one.", "bad");
      return;
    }
    doOperation(state.word.slice(0, i) + letter + state.word.slice(i + 1));
  } else if (state.tool === "stitch" && state.selectedGap >= 0) {
    const i = state.selectedGap;
    doOperation(state.word.slice(0, i) + letter + state.word.slice(i));
  } else if (state.tool === "transplant") {
    showMessage("Click a letter first, then pick its replacement.", "bad");
  } else if (state.tool === "stitch") {
    showMessage("Click a gap between letters first, then pick a letter.", "bad");
  } else {
    showMessage("SCALPEL needs no letter: just click the letter to cut.", "bad");
  }
}

function onKey(event) {
  if (state.screen === "play") {
    const key = event.key.toLowerCase();
    if (key === "1") pickTool("scalpel");
    else if (key === "2") pickTool("transplant");
    else if (key === "3") pickTool("stitch");
    else if (key === "u") undo();
    else if (key === "h") hint();
    else if (key === "d") discharge();
    else if (key === "escape") {
      state.selectedTile = -1;
      state.selectedGap = -1;
      renderAll();
    } else if (/^[a-z]$/.test(key)) {
      pickLetter(key.toUpperCase());
    }
  } else if ((event.key === "Enter" || event.key === " ") && state.screen !== "play") {
    const btn = document.querySelector("#overlay-card button");
    if (btn) btn.click();
  }
}

// ---------- rendering ----------

function renderAll() {
  renderHud();
  renderTimer();
  renderTiles();
  renderTools();
  renderAlphabet();
  renderLog();
}

function renderHud() {
  $("score").textContent = state.score;
  $("cured").textContent = `${state.cured} / ${LEVELS.length}`;
  $("streak").textContent = state.streak;
  $("strikes").textContent = `${state.strikes} / 3`;
  $("ops").textContent = state.ops;
  $("par").textContent = state.par;
  $("undo").disabled = state.history.length === 0;
}

function renderTimer() {
  const seconds = Math.ceil(state.timeLeft);
  const timer = $("timer");
  timer.textContent = `${seconds}s`;
  timer.classList.toggle("low", state.timeLeft <= 10);
  const fill = $("timerfill");
  const pct = state.timeTotal > 0 ? (state.timeLeft / state.timeTotal) * 100 : 0;
  fill.style.width = `${pct}%`;
  fill.classList.toggle("low", state.timeLeft <= 10);
}

function renderTiles() {
  const wrap = $("tiles");
  wrap.innerHTML = "";
  const word = state.word;
  for (let i = 0; i <= word.length; i++) {
    if (i < word.length) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile" + (state.selectedTile === i ? " selected" : "");
      tile.textContent = word[i];
      tile.setAttribute("aria-label", `Letter ${word[i]}, position ${i + 1}`);
      tile.addEventListener("click", () => clickTile(i));
      wrap.appendChild(tile);
    }
    if (i < word.length) {
      const gap = document.createElement("button");
      gap.type = "button";
      gap.className = "gap" + (state.selectedGap === i + 1 ? " armed" : "");
      gap.textContent = "+";
      gap.setAttribute("aria-label", `Gap after letter ${i + 1}`);
      const gapIndex = i + 1;
      gap.addEventListener("click", () => clickGap(gapIndex));
      wrap.appendChild(gap);
    }
  }
}

function renderTools() {
  for (const tool of ["scalpel", "transplant", "stitch"]) {
    $(`tool-${tool}`).classList.toggle("active", state.tool === tool);
  }
}

function renderAlphabet() {
  const strip = $("alphabet");
  if (strip.childElementCount === 0) {
    for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = ch;
      btn.addEventListener("click", () => pickLetter(ch));
      strip.appendChild(btn);
    }
  }
  const armed = (state.tool === "transplant" && state.selectedTile >= 0)
    || (state.tool === "stitch" && state.selectedGap >= 0);
  for (const btn of strip.children) btn.disabled = !armed;
}

function renderLog() {
  const ol = $("log");
  ol.innerHTML = "";
  for (const entry of state.log.slice(-12)) {
    const li = document.createElement("li");
    li.textContent = entry.text;
    if (entry.kind) li.className = entry.kind;
    ol.appendChild(li);
  }
}

function logLine(text, kind) {
  state.log.push({ text, kind });
}

function showMessage(text, kind) {
  const el = $("message");
  el.textContent = text;
  el.className = kind;
}

function flashTiles(good) {
  const tiles = document.querySelectorAll(".tile");
  tiles.forEach((t) => t.classList.add(good ? "flash-good" : "flash-bad"));
  setTimeout(() => {
    tiles.forEach((t) => t.classList.remove("flash-good", "flash-bad"));
  }, 450);
}

function hideOverlay() {
  $("overlay").classList.remove("show");
}

function showStartOverlay() {
  state.screen = "start";
  const card = $("overlay-card");
  card.className = "overlay-card";
  card.innerHTML = `
    <h2>WORD SURGEON</h2>
    <p><strong>Cure 8 patients with Scalpel, Transplant and Stitch before the monitor flatlines.</strong></p>
    <div class="howto-mini">
      <ul>
        <li><strong>SCALPEL (1):</strong> click a letter to cut it out.</li>
        <li><strong>TRANSPLANT (2):</strong> click a letter, then pick its replacement.</li>
        <li><strong>STITCH (3):</strong> click a gap, then pick a letter to add.</li>
        <li>Every operation must leave a <strong>real English word</strong>. A fake word costs 3 seconds.</li>
        <li>Cure <strong>8 patients</strong> to finish the shift. 3 flatlines end it. Par bonus +50.</li>
      </ul>
    </div>
    <p>First patient: Pete the Plant. He must become PAT. Good luck, Doctor.</p>
    <button type="button" id="start">START SHIFT</button>`;
  $("overlay").classList.add("show");
  $("start").addEventListener("click", startShift);
}

// ---------- heart monitor (ECG canvas) ----------

const ecg = $("ecg");
const ctx = ecg.getContext("2d");
let ecgPhase = 0;

function drawEcg() {
  const w = ecg.width;
  const h = ecg.height;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 22) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  const flatline = state.screen === "lose" || (state.screen === "play" && state.timeLeft <= 0);
  const urgent = state.screen === "play" && state.timeLeft <= 10;
  ctx.strokeStyle = flatline ? "#ef4444" : urgent ? "#f87171" : "#4ade80";
  ctx.lineWidth = 2;
  ctx.beginPath();
  const mid = h / 2;
  for (let x = 0; x < w; x++) {
    const t = (x + ecgPhase) % 160;
    let y = mid;
    if (!flatline) {
      if (t < 20) y = mid;
      else if (t < 28) y = mid - 8; // P wave
      else if (t < 36) y = mid;
      else if (t < 40) y = mid + 6; // Q dip
      else if (t < 46) y = mid - 26; // R spike
      else if (t < 52) y = mid + 10; // S dip
      else if (t < 70) y = mid;
      else if (t < 86) y = mid - 10; // T wave
      else y = mid;
    }
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ecgPhase += flatline ? 0 : urgent ? 3 : 2;
  requestAnimationFrame(drawEcg);
}

// ---------- screenshot presets + self test ----------

function applyShotPreset() {
  const shot = params.get("shot");
  if (!shot) return;
  startShift();
  stopTimer();
  if (shot === "start") {
    stopTimer();
    state.screen = "start";
    showStartOverlay();
  } else if (shot === "play") {
    // Mid-shift: patient 3, one operation already done, log shows it.
    startLevel(2);
    stopTimer();
    state.score = 320;
    state.cured = 2;
    state.streak = 2;
    state.timeLeft = 42;
    doOperation("SHIN");
    state.timeLeft = 42;
    stopTimer();
    renderAll();
  } else if (shot === "cure") {
    startLevel(3);
    stopTimer();
    state.score = 640;
    state.cured = 3;
    state.streak = 3;
    state.timeLeft = 38;
    doOperation("LAME");
    doOperation("LAMP");
    doOperation("LIMP");
    doOperation("LIP");
    // Hold the cured moment for the screenshot: cancel the auto-advance.
    if (state.advanceId) { clearTimeout(state.advanceId); state.advanceId = null; }
    state.timeLeft = 38;
    stopTimer();
    renderAll();
  } else if (shot === "end") {
    state.score = 1485;
    state.cured = 8;
    state.streak = 5;
    endShift(true);
    stopTimer();
  }
}

function runSelfTest() {
  const results = [];
  // 1. Every level solvable, par within 2..4, chain words all real.
  for (const lv of LEVELS) {
    const path = shortestPath(lv.patient, lv.cure);
    if (!path) { results.push(`FAIL ${lv.patient}: no path to ${lv.cure}`); continue; }
    const par = path.length - 1;
    if (par < 2 || par > 4) results.push(`FAIL ${lv.patient}: par ${par} outside 2..4`);
    const badChain = lv.chain.filter((w) => !isWord(w));
    if (badChain.length > 0) results.push(`FAIL ${lv.patient}: chain words not in dictionary: ${badChain.join(",")}`);
  }
  // 2. Play level 1 end to end through the real operation path.
  startShift();
  stopTimer();
  const ok1 = doOperation("PLAT");
  const ok2 = doOperation("PAT");
  stopTimer();
  if (!ok1 || !ok2) results.push("FAIL level 1: operations rejected");
  if (state.cured !== 1) results.push(`FAIL level 1: cured=${state.cured}, expected 1`);
  if (state.score < 100) results.push(`FAIL level 1: score=${state.score}, expected >= 100`);
  // 3. A fake word must be rejected and cost time.
  const before = state.timeLeft;
  const bad = doOperation("ZZZZ");
  if (bad) results.push("FAIL: fake word ZZZZ accepted");
  if (state.timeLeft >= before) results.push("FAIL: fake word cost no time");
  stopTimer();
  // 4. Play the whole shift: cure every remaining patient via its shortest path.
  let guard = 0;
  while (state.screen === "play" && guard < 8) {
    guard += 1;
    const path = shortestPath(state.word, level().cure);
    if (!path) { results.push(`FAIL shift: no path for ${state.word}`); break; }
    for (const step of path.slice(1)) {
      if (!doOperation(step)) { results.push(`FAIL shift: ${state.word} -> ${step} rejected`); break; }
    }
    stopTimer();
  }
  if (state.cured !== 8) results.push(`FAIL shift: cured=${state.cured}, expected 8`);
  if (state.screen !== "win") results.push(`FAIL shift: screen=${state.screen}, expected win`);
  stopTimer();
  const el = $("selftest");
  el.hidden = false;
  el.textContent = results.length === 0
    ? "SELFTEST PASS: 8 levels solvable, full 8-patient shift cured end to end, fake word rejected"
    : `SELFTEST FAIL: ${results.join(" | ")}`;
  document.title = el.textContent;
}

// ---------- wiring ----------

$("tool-scalpel").addEventListener("click", () => pickTool("scalpel"));
$("tool-transplant").addEventListener("click", () => pickTool("transplant"));
$("tool-stitch").addEventListener("click", () => pickTool("stitch"));
$("undo").addEventListener("click", undo);
$("hint").addEventListener("click", hint);
$("discharge").addEventListener("click", discharge);
document.addEventListener("keydown", onKey);

// Idle attract state behind the start overlay: patient 1 on the table.
state.word = LEVELS[0].patient;
state.timeTotal = LEVELS[0].time;
state.timeLeft = LEVELS[0].time;
state.par = shortestPath(LEVELS[0].patient, LEVELS[0].cure).length - 1;
$("patient-no").textContent = `PATIENT 1 OF ${LEVELS.length} \u2014 ${LEVELS[0].name.toUpperCase()}`;
$("ailment").textContent = `Ailment: ${LEVELS[0].ailment}`;
$("patient-word").textContent = LEVELS[0].patient;
$("cure-word").textContent = LEVELS[0].cure;
renderAll();
showStartOverlay();
requestAnimationFrame(drawEcg);

if (params.get("shot")) applyShotPreset();
if (TEST_MODE) runSelfTest();
