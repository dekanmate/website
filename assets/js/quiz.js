// Multiple-choice quiz used by tools/quiz/index.html.
//
// Question sets: the ready-made ones are listed in tools/quiz/presets/index.json
// (each { "id", "title" } points to presets/<id>.json). ?set=<id> opens one directly.
// The user can also load their own JSON file; it is read in the browser only.
//
// JSON format:
// {
//   "title": "Quiz title",
//   "questions": [
//     {
//       "category": "optional topic",
//       "type": "single",           // "single" (one correct option) or "multiple" (several)
//       "question": "Question text",
//       "options": ["A", "B", "C", "D"],
//       "answer": [1],              // 0-based indexes of the correct options
//       "explanation": "optional"
//     }
//   ]
// }
//
// Matching question (one dropdown per row, exactly one correct choice per row):
//   { "type": "match", "question": "…", "rows": ["left 1", "left 2"],
//     "options": ["right A", "right B"], "answer": [1, 0] }  // answer[k] = correct option of row k
//
// Answer options are always shuffled. Question order is shuffled when the
// "shuffle" box is ticked. The navigator always shows the original numbers.

const t = (key, vars) => window.i18n.t(key, vars);

// Resolve relative to this script (assets/js/), not the page URL, so it works
// whether the page is opened as /tools/quiz, /tools/quiz/ or /tools/quiz/index.html.
const presetsBase = new URL("../../tools/quiz/presets/", document.currentScript.src);
const presetUrl = (id) => new URL(`${id}.json`, presetsBase).href;
const isPresetId = (id) => typeof id === "string" && /^[\w-]+$/.test(id);

const $ = (id) => document.getElementById(id);
const el = {
  title: $("quiz-title"),
  start: $("start"),
  presetList: $("preset-list"),
  fileInput: $("file-input"),
  startError: $("start-error"),
  shuffleBox: $("shuffle"),
  resume: $("resume"),
  resumeInfo: $("resume-info"),
  resumeContinue: $("resume-continue"),
  resumeNew: $("resume-new"),
  quiz: $("quiz"),
  progress: $("progress"),
  verdict: $("verdict"),
  category: $("category"),
  question: $("question"),
  hint: $("hint"),
  kbdHint: $("kbd-hint"),
  backLink: $("back-link"),
  options: $("options"),
  feedback: $("feedback"),
  check: $("check"),
  prev: $("prev"),
  next: $("next"),
  navStats: $("nav-stats"),
  navGrid: $("nav-grid"),
  finish: $("finish"),
  change: $("change"),
  result: $("result"),
  score: $("score"),
  scoreDetail: $("score-detail"),
  resultGrid: $("result-grid"),
  reviewStatus: $("review-status"),
  reviewQuestion: $("review-question"),
  reviewOptions: $("review-options"),
  reviewExplanation: $("review-explanation"),
  reviewOpen: $("review-open"),
  back: $("back"),
  restart: $("restart"),
  liveShuffle: $("live-shuffle"),
  navRestart: $("nav-restart"),
  confirm: $("confirm"),
  confirmYes: $("confirm-yes"),
  confirmNo: $("confirm-no"),
  confirmTitle: $("confirm-title"),
  confirmText: $("confirm-text"),
  resumeTitle: $("resume-title"),
  resumeImport: $("resume-import"),
  resumeBack: $("resume-back"),
  importBox: $("import-box"),
  importInput: $("import-input"),
  importError: $("import-error"),
  navExport: $("nav-export"),
  resultExport: $("result-export"),
  transfer: $("transfer"),
  qr: $("qr"),
  qrError: $("qr-error"),
  transferLink: $("transfer-link"),
  transferCopy: $("transfer-copy"),
  transferShare: $("transfer-share"),
  transferClose: $("transfer-close"),
  star: $("star"),
  starWrong: $("star-wrong"),
  wrongRound: $("wrong-round"),
  navSearch: $("nav-search"),
  navFilter: $("nav-filter"),
  navEmpty: $("nav-empty"),
  navTip: $("nav-tip"),
  rangeOn: $("range-on"),
  rangeSelects: $("range-selects"),
  rangeFrom: $("range-from"),
  rangeTo: $("range-to"),
  resumeShuffle: $("resume-shuffle"),
  liveRangeOn: $("live-range-on"),
  liveRangeSelects: $("live-range-selects"),
  liveRangeFrom: $("live-range-from"),
  liveRangeTo: $("live-range-to"),
  timer: $("quiz-timer"),
  topicBox: $("topic-box"),
  groupOn: $("group-on"),
  topicSummary: $("topic-summary"),
  topicList: $("topic-list"),
  liveTopicBox: $("live-topic-box"),
  liveGroupOn: $("live-group-on"),
  liveTopicSummary: $("live-topic-summary"),
  liveTopicList: $("live-topic-list"),
};

let setTitle = "";
let questions = []; // valid questions in their original order
let numbers = []; // numbers[orig] = the question's number in the source file (1-based)
// Quiz order. Each item: { q, orig, multi, options: [{ text, isAnswer }], selected, answered, right }
let items = [];
let byOrig = []; // byOrig[orig] = position of that question in items
let index = 0; // position in items
let reviewOrig = 0;
let view = "start"; // "start" | "resume" | "quiz" | "result"
let saveKey = ""; // localStorage key of the progress
let contentKey = ""; // hash of the question set; transfer links carry it to find the same set
let finished = false;
let shuffled = true; // current question-order mode of the running quiz
let rangeNow = null; // [first, last] original index the running quiz is limited to, or null
let topicNames = []; // the set's topics in order of first appearance ("" = no category)
let topicOf = []; // topicOf[orig] = index of the question's topic in topicNames
let topicsNow = null; // topic indices the running quiz is limited to, or null for all
let grouped = false; // questions come topic by topic (in topic order), shuffled only inside a topic
let presetId = ""; // id of the loaded ready-made set, "" for an own file
let pendingImport = null; // decoded transfer link waiting for its question set
let navFilter = "all"; // which squares the navigator shows: all | correct | wrong | skipped | starred
let navQuery = ""; // search text in the navigator
let elapsedMs = 0; // quiz time counted so far, without the running stretch
let runStart = null; // Date.now() when the timer last started, null while it stands
let timerTick = null;

/* ---------- helpers ---------- */

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function answersOf(q) {
  return Array.isArray(q.answer) ? q.answer : [q.answer];
}

function typeOf(q) {
  if (q.type === "single" || q.type === "multiple" || q.type === "text" || q.type === "match") return q.type;
  return answersOf(q).length > 1 ? "multiple" : "single";
}

// Limits for question sets, so a huge or hostile file cannot freeze the page.
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_QUESTIONS = 2000;
const MAX_OPTIONS = 20;
const MAX_TEXT = 4000; // characters per question, option, category or explanation

const isText = (v) => typeof v === "string" && v.length > 0 && v.length <= MAX_TEXT;
const isOptionalText = (v) => v === undefined || v === null || (typeof v === "string" && v.length <= MAX_TEXT);

// Typed answer: exact match, only surrounding spaces are ignored.
const normalize = (text) => String(text ?? "").trim().normalize("NFC");
// An answer written as "X (Y)" also accepts X or Y on their own; the other one is
// then shown as an alternative.
function variantsOf(answer) {
  const m = String(answer).match(/^(.+?)\s*\(([^()]+)\)\s*$/);
  return m ? [answer, m[1].trim(), m[2].trim()] : [answer];
}

// Returns the alternative to show for a correct typed answer ("" if none), or null if it is wrong.
function checkTyped(q, typed) {
  const value = normalize(typed);
  for (const answer of answersOf(q)) {
    const variants = variantsOf(answer);
    const hit = variants.findIndex((v) => normalize(v) === value);
    if (hit === 1) return variants[2];
    if (hit === 2) return variants[1];
    if (hit === 0) return "";
  }
  return null;
}

const matches = (q, typed) => checkTyped(q, typed) !== null;

// The one rule for a right answer: the typed text matches, or exactly the correct options are picked.
const isRight = (item) => {
  if (item.text) return matches(item.q, item.typed);
  if (item.match) return item.picks.every((p, k) => p >= 0 && item.options[p]?.i === answersOf(item.q)[k]);
  return item.options.every((o, i) => o.isAnswer === item.selected.includes(i));
};

// Something was answered but not checked yet.
const hasInput = (item) =>
  item.text ? normalize(item.typed) !== "" : item.match ? item.picks.some((p) => p >= 0) : item.selected.length > 0;
// Ready to check: a typed text, a pick in every row, or at least one option.
const canCheck = (item) =>
  item.text ? normalize(item.typed) !== "" : item.match ? item.picks.every((p) => p >= 0) : item.selected.length > 0;

function isValid(q) {
  if (q === null || typeof q !== "object" || Array.isArray(q)) return false;
  if (!isText(q.question) || !isOptionalText(q.category) || !isOptionalText(q.explanation)) return false;
  if (q.type === "text") {
    const answers = answersOf(q);
    return answers.length > 0 && answers.length <= MAX_OPTIONS && answers.every((a) => isText(a) && a.trim() !== "");
  }
  if (q.type === "match") {
    const answers = answersOf(q);
    return (
      Array.isArray(q.rows) &&
      q.rows.length >= 2 &&
      q.rows.length <= MAX_OPTIONS &&
      q.rows.every(isText) &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      q.options.length <= MAX_OPTIONS &&
      q.options.every(isText) &&
      answers.length === q.rows.length &&
      answers.every((i) => Number.isInteger(i) && i >= 0 && i < q.options.length)
    );
  }
  return (
    Array.isArray(q.options) &&
    q.options.length >= 2 &&
    q.options.length <= MAX_OPTIONS &&
    q.options.every(isText) &&
    new Set(answersOf(q)).size === answersOf(q).length &&
    answersOf(q).length > 0 &&
    answersOf(q).every((i) => Number.isInteger(i) && i >= 0 && i < q.options.length) &&
    (typeOf(q) === "multiple" || answersOf(q).length === 1)
  );
}

// Items in the current round ("wrong answers again" leaves the others out).
const activeItems = () => items.filter((it) => !it.out);
// Is the item inside the range (null = no range)?
const inRange = (it, range) => !range || (it.orig >= range[0] && it.orig <= range[1]);
// Is the item in one of the chosen topics (null = all)?
const inTopics = (it, topics) => !topics || topics.includes(topicOf[it.orig]);
// Is the item inside both the range and the chosen topics?
const inScope = (it, range = rangeNow, topics = topicsNow) => inRange(it, range) && inTopics(it, topics);
// A "wrong answers again" round also leaves out questions inside the range.
const inRound = () => items.some((it) => it.out && inScope(it));

// Puts items in quiz order: shuffled or original, and topic by topic when grouped
// (the sort is stable, so the order inside a topic stays).
function arrange(list) {
  const a = shuffled ? shuffle(list) : [...list].sort((x, y) => x.orig - y.orig);
  return grouped ? a.sort((x, y) => topicOf[x.orig] - topicOf[y.orig]) : a;
}

// Next (dir 1) or previous (dir -1) position that is in the round, or -1.
function stepFrom(pos, dir) {
  for (let j = pos + dir; j >= 0 && j < items.length; j += dir) if (!items[j].out) return j;
  return -1;
}

function goNext() {
  const next = stepFrom(index, 1);
  if (next >= 0) goTo(next);
  else showResult();
}

function goPrev() {
  const prev = stepFrom(index, -1);
  if (prev >= 0) goTo(prev);
}

function statusOf(item) {
  if (!item.answered) return "skipped";
  return item.right ? "correct" : "wrong";
}

function show(next) {
  view = next;
  el.start.hidden = view !== "start";
  el.resume.hidden = view !== "resume";
  el.quiz.hidden = view !== "quiz";
  el.result.hidden = view !== "result";
  // Inside a quiz the top link goes back to the quiz selection, on the selection to the tools page.
  const key = view === "start" ? "quiz.toTools" : "quiz.toSelection";
  el.backLink.dataset.i18n = key;
  el.backLink.textContent = t(key);
  syncTimer();
}

/* ---------- elapsed time ---------- */
// Runs while a quiz is open and not finished, and stands while the tab is hidden.

const elapsed = () => elapsedMs + (runStart === null ? 0 : Date.now() - runStart);

// mm:ss, or h:mm:ss from one hour on.
function formatTime(ms) {
  const sec = Math.floor(ms / 1000);
  const h = Math.floor(sec / 3600);
  const ss = String(sec % 60).padStart(2, "0");
  if (h) return `${h}:${String(Math.floor(sec / 60) % 60).padStart(2, "0")}:${ss}`;
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${ss}`;
}

function paintTimer() {
  el.timer.textContent = formatTime(elapsed());
}

function setElapsed(ms) {
  elapsedMs = Math.max(0, Number(ms) || 0);
  if (runStart !== null) runStart = Date.now();
  paintTimer();
}

function syncTimer() {
  const run = view === "quiz" && !finished && !document.hidden;
  if (run && runStart === null) {
    runStart = Date.now();
    timerTick = setInterval(paintTimer, 250);
  } else if (!run && runStart !== null) {
    elapsedMs = elapsed();
    runStart = null;
    clearInterval(timerTick);
  }
  paintTimer();
}

document.addEventListener("visibilitychange", () => {
  syncTimer();
  if (document.hidden && (view === "quiz" || view === "result")) save();
});

function updateTitle() {
  const title = view === "start" ? "" : setTitle;
  el.title.textContent = title || t("quiz.title");
  document.title = title ? `${title} · dmate.dev` : t("title.quiz");
}

/* ---------- start screen ---------- */

async function loadPresetList() {
  let presets = [];
  try {
    const res = await fetch(new URL("index.json", presetsBase));
    if (res.ok) {
      const list = (await res.json())?.presets;
      presets = Array.isArray(list) ? list.filter((p) => p && typeof p === "object") : [];
    }
  } catch {
    presets = [];
  }
  // Cleared only now, so when two loads overlap the last one wins instead of both adding cards.
  el.presetList.replaceChildren();
  for (const p of presets.filter((p) => isPresetId(p.id))) {
    const li = document.createElement("li");
    const card = document.createElement("button");
    card.type = "button";
    card.className = "preset";
    const icon = document.createElement("span");
    icon.className = "preset-icon";
    icon.setAttribute("aria-hidden", "true");
    const label = typeof p.title === "string" && p.title ? p.title.slice(0, 200) : p.id;
    icon.textContent = initials(label);
    const body = document.createElement("span");
    body.className = "preset-body";
    const name = document.createElement("span");
    name.className = "preset-name";
    name.textContent = label;
    const meta = document.createElement("span");
    meta.className = "preset-meta";
    body.append(name, meta);
    const badge = document.createElement("span");
    badge.className = "preset-badge";
    badge.hidden = true;
    const arrow = document.createElement("span");
    arrow.className = "preset-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    card.append(icon, body, badge, arrow);
    card.addEventListener("click", () => openPreset(p.id));
    li.append(card);
    el.presetList.append(li);

    // Fill in the question count, topics and any saved progress once the set is loaded.
    fetch(presetUrl(p.id))
      .then((r) => r.json())
      .then((d) => {
        const valid = (Array.isArray(d?.questions) ? d.questions.slice(0, MAX_QUESTIONS) : []).filter(isValid);
        const topics = new Set(valid.map((q) => q.category).filter(Boolean)).size;
        meta.textContent = [
          t("quiz.start.count", { count: valid.length }),
          topics ? t("quiz.start.topics", { count: topics }) : "",
        ]
          .filter(Boolean)
          .join(" · ");
        const title = typeof d.title === "string" ? d.title.slice(0, 200) : "";
        const saved = readSave(saveKeyFor(p.id, title, valid), valid.length);
        if (saved) {
          const { answered, right } = savedStats(saved, valid);
          badge.textContent = saved.finished
            ? t("quiz.start.savedDone", { right, total: valid.length })
            : t("quiz.start.saved", { answered, total: valid.length });
          badge.hidden = false;
        }
      })
      .catch(() => {});
  }
}

function initials(title) {
  const words = title.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : title.slice(0, 2)).toUpperCase();
}

function showStart() {
  setUrlSet(null);
  show("start");
  el.startError.textContent = "";
  updateTitle();
  loadPresetList();
}

function setUrlSet(id) {
  const url = new URL(location.href);
  if (id) url.searchParams.set("set", id);
  else url.searchParams.delete("set");
  history.replaceState(null, "", url);
}

async function openPreset(id) {
  setUrlSet(id); // a reload comes back to this quiz
  presetId = id;
  try {
    const res = await fetch(presetUrl(id));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    useData(await res.json());
  } catch (err) {
    showStart();
    el.startError.textContent = t("quiz.start.badFile", { error: err.message });
  }
}

// Parses JSON, also when an AI reply was saved with extra text around it
// (code fences, a "---" list of skipped questions after it, etc.).
function parseLoose(text) {
  try {
    return JSON.parse(text);
  } catch (err) {
    const body = text.split(/^\s*---\s*$/m)[0].replace(/```(?:json)?/gi, "");
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start < 0 || end <= start) throw err;
    return JSON.parse(body.slice(start, end + 1));
  }
}

function loadFile(file) {
  if (!file) return;
  setUrlSet(null);
  presetId = "";
  el.startError.textContent = "";
  if (file.size > MAX_FILE_BYTES) {
    el.startError.textContent = t("quiz.start.badFile", { error: t("quiz.start.tooBig", { max: "2 MB" }) });
    return;
  }
  file
    .text()
    .then((text) => useData(parseLoose(text)))
    .catch((err) => {
      el.startError.textContent = t("quiz.start.badFile", { error: err.message });
    });
}

el.fileInput.addEventListener("change", () => {
  const file = el.fileInput.files[0];
  el.fileInput.value = "";
  loadFile(file);
});

const dropZone = document.getElementById("drop-zone");
["dragenter", "dragover"].forEach((type) =>
  dropZone.addEventListener(type, (e) => {
    e.preventDefault();
    dropZone.classList.add("dragging");
  }),
);
["dragleave", "drop"].forEach((type) =>
  dropZone.addEventListener(type, () => dropZone.classList.remove("dragging")),
);
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  loadFile(e.dataTransfer.files[0]);
});

function useData(data) {
  const list = Array.isArray(data?.questions) ? data.questions.slice(0, MAX_QUESTIONS) : [];
  const valid = list.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => isValid(q));
  if (!valid.length) throw new Error(t("quiz.start.noValid"));
  questions = valid.map((v) => v.q);
  numbers = valid.map((v) => v.n);
  topicNames = [...new Set(questions.map((q) => q.category || ""))];
  topicOf = questions.map((q) => topicNames.indexOf(q.category || ""));
  setTitle = typeof data.title === "string" ? data.title.slice(0, 200) : "";
  contentKey = keyFor(setTitle, questions);
  saveKey = saveKeyFor(presetId, setTitle, questions);
  loadStars();
  fillTopics();
  if (pendingImport) {
    const data = pendingImport;
    pendingImport = null;
    if (data.key === contentKey) {
      offerImport(data);
      return;
    }
    askResume(loadSave());
    el.importBox.hidden = false;
    el.importError.textContent = t("quiz.import.otherQuiz");
    return;
  }
  askResume(loadSave());
}

/* ---------- quiz ---------- */

function startQuiz() {
  lastShown = null;
  clearSave();
  finished = false;
  setElapsed(0);
  const order = questions.map((q, orig) => ({ q, orig }));
  setShuffleBoxes(el.shuffleBox.checked);
  setGroupBoxes(el.groupOn.checked);
  items = arrange(order).map(({ q, orig }) => {
    const answers = answersOf(q);
    const text = typeOf(q) === "text";
    const match = typeOf(q) === "match";
    return {
      q,
      orig,
      multi: typeOf(q) === "multiple",
      text,
      match,
      typed: "",
      options: text ? [] : shuffle(q.options.map((text, i) => ({ text, i, isAnswer: !match && answers.includes(i) }))),
      selected: [],
      picks: match ? q.rows.map(() => -1) : [],
      answered: false,
      right: false,
      starred: stars.has(orig),
      out: false,
    };
  });
  // Questions outside the chosen range sit out until the range changes.
  rangeNow = currentRange();
  topicsNow = currentTopics();
  // Range and topics with nothing in common: the topics give way.
  if (!items.some((it) => inScope(it))) topicsNow = null;
  for (const it of items) it.out = !inScope(it);
  index = Math.max(0, stepFrom(-1, 1));
  beginItems();
  showQuiz();
}

/* ---------- question range (from–to, original numbering) ---------- */
// Kept per question set, apart from the progress, so it survives "Start over".
// The launch screen and the navigator show the same setting.

const rangeKey = () => saveKey.replace("quiz-progress:", "quiz-range:");
const rangeControls = [
  { on: el.rangeOn, from: el.rangeFrom, to: el.rangeTo, box: el.rangeSelects, live: false },
  { on: el.liveRangeOn, from: el.liveRangeFrom, to: el.liveRangeTo, box: el.liveRangeSelects, live: true },
];
let rangePref = { on: false, from: 0, to: 0 };
let rangeDirty = false; // changed on the launch screen since it opened

const validRange = (r) => Array.isArray(r) && r.length === 2 && isIndex(r[0], questions.length) && isIndex(r[1], questions.length) && r[0] <= r[1];

function loadRange() {
  try {
    const r = JSON.parse(localStorage.getItem(rangeKey()) || "null");
    if (r && validRange([r.from, r.to])) return { on: Boolean(r.on), from: r.from, to: r.to };
  } catch {
    // broken or blocked storage: full range
  }
  return { on: false, from: 0, to: questions.length - 1 };
}

function saveRange() {
  try {
    localStorage.setItem(rangeKey(), JSON.stringify(rangePref));
  } catch {
    // storage blocked: the range lasts for this visit only
  }
}

// [first, last] question index (original order) when the range is on, else null.
const currentRange = () => (rangePref.on && validRange([rangePref.from, rangePref.to]) ? [rangePref.from, rangePref.to] : null);

// Shows the setting on both sets of controls. "To" cannot go below "from" and "from" cannot go above "to".
function paintRange() {
  for (const c of rangeControls) {
    c.on.checked = rangePref.on;
    c.from.value = String(rangePref.from);
    c.to.value = String(rangePref.to);
    for (const o of c.to.options) o.disabled = Number(o.value) < rangePref.from;
    for (const o of c.from.options) o.disabled = Number(o.value) > rangePref.to;
    c.box.classList.toggle("off", !rangePref.on);
    c.from.disabled = c.to.disabled = !rangePref.on;
  }
}

// Fills the dropdowns; `range` is the range of a save ([a, b] or null), else the stored setting is used.
function fillRange(range) {
  const options = () => questions.map((_, orig) => new Option(String(numbers[orig]), String(orig)));
  for (const c of rangeControls) {
    c.from.replaceChildren(...options());
    c.to.replaceChildren(...options());
  }
  rangePref = loadRange();
  if (range !== undefined) rangePref = validRange(range) ? { on: true, from: range[0], to: range[1] } : { ...rangePref, on: false };
  rangeDirty = false;
  paintRange();
}

// Keeps the controls on the range a restored or imported save was made with.
function syncRange(range) {
  rangePref = validRange(range) ? { on: true, from: range[0], to: range[1] } : { ...rangePref, on: false };
  paintRange();
  saveRange();
}

// Applies the setting to the running quiz: answers, stars and order stay, only what is in play changes.
// The chosen topics work the same way.
function applyRange() {
  const next = currentRange();
  let nextTopics = currentTopics();
  if (!items.some((it) => inScope(it, next, nextTopics))) nextTopics = null;
  // Questions left out by a "wrong answers again" round stay out if they were in the old range.
  const roundOut = (it) => it.out && inScope(it);
  let out = items.map((it) => !inScope(it, next, nextTopics) || roundOut(it));
  if (out.every(Boolean)) out = items.map((it) => !inScope(it, next, nextTopics));
  // Questions coming back into play behind the current one would be skipped: in shuffled
  // or topic-by-topic order they move ahead, among the questions still to come.
  const back = new Set(items.filter((it, k) => k < index && it.out && !out[k]));
  items.forEach((it, k) => (it.out = out[k]));
  rangeNow = next;
  topicsNow = nextTopics;
  if (back.size && (shuffled || grouped)) {
    const head = items.slice(0, index + 1).filter((it) => !back.has(it));
    items = [...head, ...arrange([...back, ...items.slice(index + 1)])];
    index = head.length - 1;
    beginItems();
  }
  if (items[index].out) {
    const after = stepFrom(index, 1);
    index = after >= 0 ? after : stepFrom(index, -1);
  }
  lastShown = null;
}

for (const c of rangeControls) {
  const changed = (edit) => {
    edit();
    if (rangePref.to < rangePref.from) {
      if (edit === pickTo) rangePref.from = rangePref.to;
      else rangePref.to = rangePref.from;
    }
    paintRange();
    saveRange();
    if (!c.live) {
      rangeDirty = true;
      return;
    }
    if (!items.length) return;
    applyRange();
    showQuiz();
    save();
  };
  const pickTo = () => (rangePref.to = Number(c.to.value));
  c.on.addEventListener("change", () => {
    changed(() => (rangePref.on = c.on.checked));
    if (c.live) c.on.blur(); // give the keyboard back to the quiz
  });
  c.from.addEventListener("change", () => changed(() => (rangePref.from = Number(c.from.value))));
  c.to.addEventListener("change", () => changed(pickTo));
}

/* ---------- topics: topic by topic, and which topics are in play ---------- */
// Only shown when the set has at least two topics. The chosen topics are kept per
// question set like the range; the launch screen and the navigator show the same setting.

const topicsKey = () => saveKey.replace("quiz-progress:", "quiz-topics:");
const topicControls = [
  { box: el.topicBox, group: el.groupOn, summary: el.topicSummary, list: el.topicList, live: false },
  { box: el.liveTopicBox, group: el.liveGroupOn, summary: el.liveTopicSummary, list: el.liveTopicList, live: true },
];
let topicPref = []; // chosen topic indices; all of them = no limit
let topicsDirty = false; // changed on the launch screen since it opened

const validTopics = (list) =>
  Array.isArray(list) && list.length > 0 && list.every((k) => isIndex(k, topicNames.length)) && new Set(list).size === list.length;
const allTopics = () => topicNames.map((_, k) => k);

function loadTopics() {
  try {
    const list = JSON.parse(localStorage.getItem(topicsKey()) || "null");
    if (validTopics(list)) return list;
  } catch {
    // broken or blocked storage: every topic
  }
  return allTopics();
}

function saveTopics() {
  try {
    if (topicPref.length === topicNames.length) localStorage.removeItem(topicsKey());
    else localStorage.setItem(topicsKey(), JSON.stringify(topicPref));
  } catch {
    // storage blocked: the choice lasts for this visit only
  }
}

// Chosen topic indices when only some are chosen, else null.
const currentTopics = () =>
  topicNames.length > 1 && validTopics(topicPref) && topicPref.length < topicNames.length ? [...topicPref].sort((a, b) => a - b) : null;

function topicLabel(k) {
  return topicNames[k] || t("quiz.topics.none");
}

// Builds the checkbox lists; `topics` is the choice of a save (array or null), else the stored choice is used.
function fillTopics(topics) {
  const counts = topicNames.map((_, k) => topicOf.filter((x) => x === k).length);
  for (const c of topicControls) {
    c.box.hidden = topicNames.length < 2;
    const all = document.createElement("button");
    all.type = "button";
    all.className = "link-button topic-all";
    all.dataset.i18n = "quiz.topics.all";
    all.textContent = t("quiz.topics.all");
    all.addEventListener("click", () => topicsChanged(c, allTopics()));
    const boxes = topicNames.map((_, k) => {
      const label = document.createElement("label");
      label.className = "topic-check";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = String(k);
      input.addEventListener("change", () => {
        const picked = [...c.list.querySelectorAll("input")].filter((i) => i.checked).map((i) => Number(i.value));
        topicsChanged(c, picked);
      });
      const name = document.createElement("span");
      name.className = "topic-name";
      name.textContent = topicLabel(k);
      if (!topicNames[k]) name.dataset.i18n = "quiz.topics.none";
      const count = document.createElement("span");
      count.className = "topic-count";
      count.textContent = String(counts[k]);
      label.append(input, name, count);
      return label;
    });
    c.list.replaceChildren(all, ...boxes);
  }
  topicPref = topics !== undefined && validTopics(topics) ? [...topics] : topics === null ? allTopics() : loadTopics();
  topicsDirty = false;
  paintTopics();
}

function paintTopics() {
  const n = topicPref.length;
  for (const c of topicControls) {
    const inputs = [...c.list.querySelectorAll("input")];
    for (const input of inputs) {
      input.checked = topicPref.includes(Number(input.value));
      input.disabled = input.checked && n === 1; // at least one topic stays
    }
    c.summary.textContent =
      n === topicNames.length
        ? t("quiz.topics.summaryAll", { total: topicNames.length })
        : t("quiz.topics.summary", { n, total: topicNames.length });
  }
}

// Keeps the controls on the topics a restored save was made with.
function syncTopics(topics) {
  topicPref = validTopics(topics) ? [...topics] : allTopics();
  paintTopics();
  saveTopics();
}

function topicsChanged(c, picked) {
  if (!picked.length) return paintTopics();
  topicPref = picked;
  paintTopics();
  saveTopics();
  if (!c.live) {
    topicsDirty = true;
    return;
  }
  if (!items.length) return;
  applyRange();
  showQuiz();
  save();
}

// All topic-by-topic switches show the same mode.
function setGroupBoxes(on) {
  grouped = on;
  el.groupOn.checked = el.liveGroupOn.checked = on;
}

// Puts the running quiz in the new order. Shuffled without topics keeps what was
// already shown (like the shuffle switch); otherwise it continues at the first open question.
function reorder() {
  if (shuffled && !grouped) {
    items = [...items.slice(0, index + 1), ...arrange(items.slice(index + 1))];
  } else {
    items = arrange(items);
    const firstOpen = items.findIndex((it) => !it.answered && !it.out);
    index = firstOpen >= 0 ? firstOpen : Math.max(0, items.findLastIndex((it) => !it.out));
    lastShown = null;
  }
  beginItems();
}

el.liveGroupOn.addEventListener("change", () => {
  setGroupBoxes(el.liveGroupOn.checked);
  el.liveGroupOn.blur(); // give the keyboard back to the quiz
  if (!items.length) return;
  reorder();
  showQuiz();
  save();
});

function beginItems() {
  byOrig = [];
  items.forEach((item, pos) => (byOrig[item.orig] = pos));
  buildGrid(el.navGrid, (orig) => goTo(byOrig[orig]));
}

// Small position number in front of an option; it matches the 1–9 keys.
function optionNumber(i) {
  const num = document.createElement("span");
  num.className = "option-num";
  num.setAttribute("aria-hidden", "true");
  num.textContent = String(i + 1);
  return num;
}

// Option row with its number in front.
function optionButton(item, option, i) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = item.multi ? "option multi" : "option single";
  button.textContent = option.text;
  button.prepend(optionNumber(i));
  return button;
}

// Builds an option row showing the answered state of an item.
function answeredOption(item, option, i) {
  const button = optionButton(item, option, i);
  button.disabled = true;
  const picked = item.selected.includes(i);
  if (picked) button.classList.add("picked");
  if (option.isAnswer) button.classList.add("correct");
  else if (picked) button.classList.add("wrong");
  if (option.isAnswer && !picked && item.multi) button.classList.add("missed");
  if (picked) {
    const tag = document.createElement("span");
    tag.className = "tag-you";
    tag.textContent = t("quiz.yourAnswer");
    button.append(tag);
  }
  return button;
}

let lastShown = null;

// Restarts a CSS animation class on an element.
function replay(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth; // force reflow so the animation runs again
  node.classList.add(cls);
}

function render() {
  const item = items[index];
  const { q } = item;
  const body = el.question.closest(".quiz-body");
  if (lastShown !== item) {
    lastShown = item;
    replay(body, "enter");
  } else {
    // Same question drawn again (pick, check, language switch): no slide-in.
    body.classList.remove("enter");
  }

  el.progress.textContent = t("quiz.progress", { n: numbers[item.orig] });
  const pos = items.slice(0, index + 1).filter((it) => !it.out).length;
  el.category.textContent = [q.category, t("quiz.position", { pos, total: activeItems().length })]
    .filter(Boolean)
    .join(" · ");
  el.question.textContent = q.question;
  el.hint.textContent = t(
    item.text ? "quiz.hint.text" : item.match ? "quiz.hint.match" : item.multi ? "quiz.hint.multi" : "quiz.hint.single",
  );

  el.options.replaceChildren();
  if (item.text) el.options.append(...textAnswer(item));
  if (item.match) el.options.append(...matchRows(item));
  else
  item.options.forEach((option, i) => {
    if (item.answered) {
      el.options.append(answeredOption(item, option, i));
      return;
    }
    const button = optionButton(item, option, i);
    if (item.multi) {
      const on = item.selected.includes(i);
      button.classList.toggle("picked", on);
      button.setAttribute("aria-pressed", String(on));
      button.addEventListener("click", () => {
        item.selected = item.selected.includes(i)
          ? item.selected.filter((x) => x !== i)
          : [...item.selected, i];
        const now = item.selected.includes(i);
        button.classList.toggle("picked", now);
        button.setAttribute("aria-pressed", String(now));
        el.check.disabled = item.selected.length === 0;
        save();
      });
    } else {
      button.addEventListener("click", () => {
        item.selected = [i];
        submit();
      });
    }
    el.options.append(button);
  });

  el.verdict.className = "verdict";
  el.feedback.textContent = "";
  if (item.answered) {
    el.verdict.textContent = t(item.right ? "quiz.correct" : "quiz.wrong");
    el.verdict.classList.add(item.right ? "ok" : "bad");
    el.feedback.textContent = q.explanation || "";
  } else {
    el.verdict.textContent = t("quiz.status.skipped");
  }

  el.check.hidden = !(item.multi || item.text || item.match) || item.answered;
  el.check.disabled = !canCheck(item);
  el.prev.disabled = stepFrom(index, -1) < 0;
  el.next.textContent = t(stepFrom(index, 1) >= 0 ? "quiz.next" : "quiz.seeResults");
  paintStar(item);
  paintGrid(el.navGrid, item.orig);
  updateStats();
  if (item.text && !item.answered && window.matchMedia("(hover: hover)").matches) {
    el.options.querySelector("input")?.focus({ preventScroll: true });
  }
}

// Rows of a matching question: the left text and a dropdown of the right-hand options.
// Once checked (or in the review) the dropdowns are locked and wrong rows show the right pair.
function matchRows(item, review = false) {
  const answers = answersOf(item.q);
  return item.q.rows.map((label, k) => {
    const row = document.createElement("div");
    row.className = "match-row";
    const name = document.createElement("span");
    name.className = "match-label";
    name.id = `match-${review ? "r" : "q"}-${k}`;
    name.textContent = label;
    const select = document.createElement("select");
    select.className = "match-select";
    select.setAttribute("aria-labelledby", name.id);
    const empty = document.createElement("option");
    empty.value = "-1";
    empty.textContent = t("quiz.match.choose");
    select.append(empty, ...item.options.map((o, p) => {
      const option = document.createElement("option");
      option.value = String(p);
      option.textContent = o.text;
      return option;
    }));
    select.value = String(item.picks[k]);
    row.append(name, select);
    if (item.answered || review) {
      select.disabled = true;
      const ok = item.picks[k] >= 0 && item.options[item.picks[k]].i === answers[k];
      if (item.answered) row.classList.add(ok ? "correct" : "wrong");
      if (!ok) {
        const fix = document.createElement("p");
        fix.className = "text-solution match-fix";
        const strong = document.createElement("strong");
        strong.textContent = item.q.options[answers[k]];
        fix.append(`${t("quiz.solution")} `, strong);
        row.append(fix);
      }
      return row;
    }
    select.addEventListener("change", () => {
      item.picks[k] = Number(select.value);
      el.check.disabled = !canCheck(item);
      save();
    });
    return row;
  });
}

// Input row of a typed-answer question (or its result once checked).
function textAnswer(item) {
  const input = document.createElement("input");
  input.type = "text";
  input.className = "text-answer";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.setAttribute("aria-label", t("quiz.typeHere"));
  input.placeholder = t("quiz.typeHere");
  input.value = item.typed;
  if (item.answered) {
    input.disabled = true;
    input.classList.add(item.right ? "correct" : "wrong");
    if (!item.right) return [input, solutionLine(item)];
    return [input, ...alternativeLine(item)];
  }
  input.addEventListener("input", () => {
    item.typed = input.value;
    el.check.disabled = normalize(item.typed) === "";
    save();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      showResult();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (normalize(item.typed) !== "") submit();
    } else if (e.key === "Escape") {
      input.blur();
    }
  });
  return [input];
}

// "<label> <strong>text</strong>" line under a typed answer.
function answerLine(className, labelKey, text) {
  const p = document.createElement("p");
  p.className = className;
  const label = document.createElement("span");
  label.textContent = `${t(labelKey)} `;
  const answer = document.createElement("strong");
  answer.textContent = text;
  p.append(label, answer);
  return p;
}

const solutionLine = (item) => answerLine("text-solution", "quiz.solution", answersOf(item.q).join(" / "));

function alternativeLine(item) {
  const alt = checkTyped(item.q, item.typed);
  return alt ? [answerLine("text-solution text-alt", "quiz.alternative", alt)] : [];
}

// Read-only typed answer for the results review.
function textReview(item) {
  const box = document.createElement("div");
  box.className = `text-answer text-review ${item.answered ? (item.right ? "correct" : "wrong") : ""}`;
  if (item.answered) {
    box.textContent = item.typed || "—";
  } else {
    box.classList.add("text-unanswered");
    box.textContent = t("quiz.status.skipped");
  }
  return item.right ? [box, ...alternativeLine(item)] : [box, solutionLine(item)];
}

function submit() {
  const item = items[index];
  item.answered = true;
  item.right = isRight(item);
  render();
  replay(el.verdict, "pop");
  if (!item.right) replay(el.options, "shake");
  save();
  el.next.focus();
}

function goTo(pos) {
  index = pos;
  showQuiz();
  save();
}

function showQuiz() {
  show("quiz");
  updateTitle();
  render();
  revealCurrent(el.navGrid);
}

// Scrolls only the grid box so the current square is visible. scrollIntoView would also
// scroll the page whenever the square sits below the fold (e.g. the navigator under the card).
function revealCurrent(grid) {
  const button = grid.querySelector(".current");
  if (!button) return;
  const box = grid.getBoundingClientRect();
  const at = button.getBoundingClientRect();
  if (at.top < box.top) grid.scrollTop += at.top - box.top;
  else if (at.bottom > box.bottom) grid.scrollTop += at.bottom - box.bottom;
}

/* ---------- square grids (navigator and results), in original order ---------- */

function buildGrid(grid, onPick) {
  grid.replaceChildren();
  questions.forEach((_, orig) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(numbers[orig]);
    button.dataset.orig = String(orig);
    button.addEventListener("click", () => onPick(orig));
    grid.append(button);
  });
}

// Lower case without accents, for searching ("hálózat" matches "halozat").
const fold = (text) => String(text).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function inFilter(item, filter) {
  if (filter === "all") return true;
  if (filter === "starred") return item.starred;
  return statusOf(item) === filter;
}

function matchesQuery(orig, query) {
  if (!query) return true;
  if (/^\d+$/.test(query) && String(numbers[orig]) === query) return true;
  return fold(questions[orig].question).includes(fold(query));
}

function paintGrid(grid, currentOrig) {
  const filtered = grid === el.navGrid;
  let visible = 0;
  [...grid.children].forEach((button, orig) => {
    const item = items[byOrig[orig]];
    const status = statusOf(item);
    button.className = status === "skipped" ? "" : status;
    if (item.starred) button.classList.add("starred");
    if (orig === currentOrig) button.classList.add("current");
    button.setAttribute("aria-label", t("quiz.navTitle", { n: numbers[orig], status: t(`quiz.status.${status}`) }));
    if (filtered) {
      button.hidden = item.out || !(inFilter(item, navFilter) && matchesQuery(orig, navQuery));
      if (!button.hidden) visible++;
    } else button.hidden = Boolean(item.out);
  });
  if (filtered) {
    el.navEmpty.hidden = visible > 0;
    updateFilterCounts();
  }
}

function updateFilterCounts() {
  for (const button of el.navFilter.querySelectorAll("button")) {
    const filter = button.dataset.filter;
    button.querySelector(".nf-count").textContent = String(activeItems().filter((it) => inFilter(it, filter)).length);
    button.title = t(`quiz.filter.${filter}`);
    button.setAttribute("aria-label", t(`quiz.filter.${filter}`));
    button.setAttribute("aria-pressed", String(filter === navFilter));
  }
}

el.navFilter.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-filter]");
  if (!button) return;
  navFilter = button.dataset.filter;
  paintGrid(el.navGrid, items[index]?.orig);
});

el.navSearch.addEventListener("input", () => {
  navQuery = el.navSearch.value.trim();
  paintGrid(el.navGrid, items[index]?.orig);
});
el.navSearch.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    el.navSearch.value = "";
    navQuery = "";
    paintGrid(el.navGrid, items[index]?.orig);
    el.navSearch.blur();
  }
});

/* ---------- tooltip with the question text on the squares ---------- */

document.body.append(el.navTip);

function showTip(button) {
  const orig = Number(button.dataset.orig);
  const item = items[byOrig[orig]];
  if (!item) return;
  const head = document.createElement("span");
  head.className = "nav-tip-head";
  head.textContent = `${t("quiz.progress", { n: numbers[orig] })} · ${t(`quiz.status.${statusOf(item)}`)}${item.starred ? " · ★" : ""}`;
  const body = document.createElement("span");
  body.className = "nav-tip-text";
  body.textContent = item.q.question;
  el.navTip.replaceChildren(head, body);
  el.navTip.hidden = false;
  const r = button.getBoundingClientRect();
  const tip = el.navTip.getBoundingClientRect();
  let left = r.left + r.width / 2 - tip.width / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - tip.width - 8));
  let top = r.top - tip.height - 8;
  if (top < 8) top = r.bottom + 8;
  el.navTip.style.left = `${left}px`;
  el.navTip.style.top = `${top}px`;
}

function hideTip() {
  el.navTip.hidden = true;
}

for (const grid of [el.navGrid, el.resultGrid]) {
  grid.addEventListener("mouseover", (e) => {
    const button = e.target.closest("button[data-orig]");
    if (button && window.matchMedia("(hover: hover)").matches) showTip(button);
  });
  grid.addEventListener("mouseleave", hideTip);
  grid.addEventListener("focusin", (e) => {
    const button = e.target.closest("button[data-orig]");
    if (button && button.matches(":focus-visible")) showTip(button);
  });
  grid.addEventListener("focusout", hideTip);
  grid.addEventListener("scroll", hideTip, { passive: true });
  grid.addEventListener("click", hideTip);
}
window.addEventListener("scroll", hideTip, { passive: true });

/* ---------- starred questions ---------- */

function paintStar(item) {
  el.star.textContent = item.starred ? "★" : "☆";
  el.star.classList.toggle("on", item.starred);
  el.star.setAttribute("aria-pressed", String(item.starred));
  el.star.title = t(item.starred ? "quiz.star.remove" : "quiz.star.add");
  el.star.setAttribute("aria-label", el.star.title);
}

function toggleStar() {
  const item = items[index];
  if (!item) return;
  item.starred = !item.starred;
  saveStars();
  paintStar(item);
  replay(el.star, "pop");
  paintGrid(el.navGrid, item.orig);
  save();
}

el.star.addEventListener("click", toggleStar);
el.wrongRound.addEventListener("click", startWrongRound);

// Results page: a new round with only the questions answered wrong last time.
function paintWrongRound() {
  const wrong = items.filter((it) => statusOf(it) === "wrong" && inRange(it, rangeNow)).length;
  el.wrongRound.hidden = wrong === 0;
  el.wrongRound.textContent = t("quiz.round.button", { count: wrong });
}

function startWrongRound() {
  const wrong = items.filter((it) => statusOf(it) === "wrong" && inRange(it, rangeNow));
  if (!wrong.length) return;
  for (const it of items) {
    if (!wrong.includes(it)) {
      it.out = true;
      continue;
    }
    it.out = false;
    it.answered = false;
    it.right = false;
    it.selected = [];
    it.typed = "";
    if (it.match) it.picks = it.q.rows.map(() => -1);
    it.options = shuffle(it.options);
  }
  const round = arrange(wrong);
  items = [...round, ...items.filter((it) => it.out)];
  index = 0;
  finished = false;
  lastShown = null;
  setElapsed(0);
  beginItems();
  save();
  showQuiz();
}

// Results page: star every wrongly answered question in one go.
function paintStarWrong() {
  const open = items.filter((it) => statusOf(it) === "wrong" && !it.starred).length;
  const wrong = items.filter((it) => statusOf(it) === "wrong" && inRange(it, rangeNow)).length;
  el.starWrong.disabled = open === 0;
  el.starWrong.textContent = wrong && !open ? t("quiz.starWrong.done") : t("quiz.starWrong.button", { count: open });
}

el.starWrong.addEventListener("click", () => {
  for (const it of items) if (statusOf(it) === "wrong") it.starred = true;
  saveStars();
  save();
  paintGrid(el.resultGrid, reviewOrig);
  paintStarWrong();
  replay(el.starWrong, "pop");
});

function updateStats() {
  const list = activeItems();
  const answered = list.filter((i) => i.answered).length;
  const right = list.filter((i) => i.right).length;
  el.navStats.textContent = (inRound() ? `${t("quiz.round.tag")} · ` : "") + t("quiz.navStats", {
    answered,
    total: list.length,
    right,
    wrong: answered - right,
  });
}

/* ---------- results ---------- */

// Questions with a pick or typed text that were never checked get checked now.
function checkPending() {
  for (const item of items) {
    if (item.answered || item.out) continue;
    if (hasInput(item)) {
      item.answered = true;
      item.right = isRight(item);
    }
  }
}

function showResult() {
  checkPending();
  finished = true;
  syncTimer(); // stops the clock; "Back to quiz" goes on from here
  save();
  const list = activeItems();
  const answered = list.filter((i) => i.answered).length;
  const right = list.filter((i) => i.right).length;
  const percent = Math.round((right / list.length) * 100);
  el.score.textContent = (inRound() ? `${t("quiz.round.tag")} · ` : "") + t("quiz.score", { right, total: list.length, percent });
  el.scoreDetail.textContent = t("quiz.scoreDetail", {
    wrong: answered - right,
    skipped: list.length - answered,
  }) + ` ${t("quiz.time", { time: formatTime(elapsed()) })}`;

  buildGrid(el.resultGrid, (orig) => {
    showReview(orig);
    // On narrow screens the review is below the long grid: bring it into view.
    if (window.matchMedia("(max-width: 40rem)").matches) {
      el.reviewStatus.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  paintStarWrong();
  paintWrongRound();
  show("result");
  updateTitle();
  const firstWrong = questions.findIndex((_, orig) => !items[byOrig[orig]].right && !items[byOrig[orig]].out);
  const firstIn = questions.findIndex((_, orig) => !items[byOrig[orig]].out);
  showReview(firstWrong >= 0 ? firstWrong : Math.max(0, firstIn));
  window.scrollTo({ top: 0 });
}

function showReview(orig) {
  reviewOrig = orig;
  const item = items[byOrig[orig]];
  const status = statusOf(item);
  paintGrid(el.resultGrid, orig);
  el.reviewStatus.className = `review-status ${status}`;
  el.reviewStatus.textContent = `${t("quiz.progress", { n: numbers[orig] })} · ${t(`quiz.status.${status}`)}`;
  el.reviewQuestion.textContent = item.q.question;
  el.reviewOptions.replaceChildren(
    ...(item.text
      ? textReview(item)
      : item.match
        ? matchRows(item, true)
        : item.options.map((option, k) => answeredOption(item, option, k))),
  );
  el.reviewExplanation.textContent = item.q.explanation || "";
}

/* ---------- saved progress (localStorage) ---------- */
// One save per question set. Presets are keyed by their id, so fixing a typo in
// a preset keeps everyone's progress. Uploaded files are keyed by a hash of their
// content, so a changed file does not reuse an old save.

function hash(text) {
  let h = 0x811c9dc5; // FNV-1a
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

function save() {
  if (!saveKey || !items.length) return;
  const data = {
    v: 1,
    savedAt: Date.now(),
    title: setTitle,
    index,
    finished,
    shuffled,
    r: rangeNow,
    g: grouped,
    tp: topicsNow || undefined,
    elapsed: Math.floor(elapsed() / 1000), // seconds; older saves have none
    items: items.map((it) =>
      it.text
        ? { o: it.orig, opts: [], t: it.typed, a: it.answered, s: it.starred || undefined, x: it.out || undefined }
        : {
            o: it.orig,
            opts: it.options.map((op) => op.i),
            sel: it.selected,
            m: it.match ? it.picks : undefined,
            a: it.answered,
            s: it.starred || undefined,
            x: it.out || undefined,
          },
    ),
  };
  try {
    localStorage.setItem(saveKey, JSON.stringify(data));
  } catch {
    // Storage full or blocked: progress is simply not kept.
  }
}

function keyFor(title, list) {
  return `quiz-progress:${hash(JSON.stringify([title, list]))}`;
}

const starsKeyOf = (key) => key.replace("quiz-progress:", "quiz-stars:");

// Progress key of a question set. Preset saves made before the id keys sit under
// the content hash: they are moved to the id key once, if that has nothing yet.
function saveKeyFor(id, title, list) {
  const old = keyFor(title, list);
  if (!id) return old;
  const key = `quiz-progress:preset:${id}`;
  try {
    for (const [from, to] of [[old, key], [starsKeyOf(old), starsKeyOf(key)]]) {
      const value = localStorage.getItem(from);
      if (value === null || localStorage.getItem(to) !== null) continue;
      localStorage.setItem(to, value);
      localStorage.removeItem(from);
    }
  } catch {
    // Storage full or blocked: the old save simply stays where it is.
  }
  return key;
}

function loadSave() {
  return readSave(saveKey, questions.length);
}

function readSave(key, count) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (!data || typeof data !== "object" || data.v !== 1 || !Array.isArray(data.items)) return null;
    if (data.items.length !== count) return null;
    if (!data.items.every((it) => validSavedItem(it, count))) return null;
    if (!data.items.some((it) => it.a || (it.sel || []).length || (it.m || []).some((p) => p >= 0) || it.t || it.s) && !data.index) return null;
    return data;
  } catch {
    return null;
  }
}

const isIndex = (v, max) => Number.isInteger(v) && v >= 0 && v < max;

// Checks one saved item: a question number, a permutation of its options and the picks.
function validSavedItem(it, count) {
  if (!it || typeof it !== "object" || !isIndex(it.o, count)) return false;
  if (!Array.isArray(it.opts) || it.opts.length > MAX_OPTIONS) return false;
  if (it.t !== undefined && !(typeof it.t === "string" && it.t.length <= MAX_TEXT)) return false;
  // Answered with no option order: only a typed answer (text, or "ok" from a transfer link).
  if (it.opts.length === 0 && it.a && typeof it.t !== "string" && it.ok !== true) return false;
  if (!it.opts.every((i) => isIndex(i, it.opts.length)) || new Set(it.opts).size !== it.opts.length) return false;
  if (it.sel !== undefined && !(Array.isArray(it.sel) && it.sel.every((k) => isIndex(k, it.opts.length)))) return false;
  // Matching picks: one per row, -1 = nothing picked yet.
  if (it.m !== undefined && !(Array.isArray(it.m) && it.m.length <= MAX_OPTIONS && it.m.every((p) => p === -1 || isIndex(p, it.opts.length)))) return false;
  return true;
}

/* ---------- starred questions, kept apart from the progress ---------- */
// Stars survive "Start over": they are stored under their own key per question set.

let stars = new Set();
const starsKey = () => starsKeyOf(saveKey);

function loadStars() {
  stars = new Set();
  try {
    const list = JSON.parse(localStorage.getItem(starsKey()) || "[]");
    if (Array.isArray(list)) for (const o of list) if (isIndex(o, questions.length)) stars.add(o);
  } catch {
    // broken or blocked storage: no stars
  }
}

function saveStars() {
  stars = new Set(items.filter((it) => it.starred).map((it) => it.orig));
  try {
    if (stars.size) localStorage.setItem(starsKey(), JSON.stringify([...stars].sort((a, b) => a - b)));
    else localStorage.removeItem(starsKey());
  } catch {
    // storage blocked: stars last for this visit only
  }
}

function clearSave() {
  try {
    if (saveKey) localStorage.removeItem(saveKey);
  } catch {
    // ignore
  }
}

// Builds a quiz item from one saved entry; null if it does not fit the question.
function itemFromSave(s, q) {
  if (!q || !Array.isArray(s.opts)) return null;
  const base = { q, orig: s.o, answered: Boolean(s.a), right: false, starred: s.s === true || stars.has(s.o), out: s.x === true };
  let item;
  if (typeOf(q) === "text") {
    if (s.opts.length) return null;
    const typed = typeof s.t === "string" ? s.t : s.ok ? answersOf(q)[0] : "";
    item = { ...base, multi: false, text: true, match: false, typed, options: [], selected: [], picks: [] };
  } else {
    if (s.opts.length === 0 && s.a) return null;
    // Unanswered items from a transfer link carry no option order: shuffle them here.
    const opts = s.opts.length === 0 && !s.a ? shuffle(q.options.map((_, i) => i)) : s.opts;
    if (opts.length !== q.options.length) return null;
    const answers = answersOf(q);
    const options = opts.map((i) => ({ text: q.options[i], i, isAnswer: answers.includes(i) }));
    if (options.some((o) => o.text === undefined)) return null;
    const match = typeOf(q) === "match";
    if (match) options.forEach((o) => (o.isAnswer = false));
    const selected = match ? [] : (Array.isArray(s.sel) ? s.sel : []).filter((k) => Number.isInteger(k) && k >= 0 && k < options.length);
    // A save made before the question became a matching one has no row picks: start that question fresh.
    const picks = match ? (Array.isArray(s.m) && s.m.length === q.rows.length ? [...s.m] : q.rows.map(() => -1)) : [];
    if (match && !picks.some((p) => p >= 0)) base.answered = false;
    item = { ...base, multi: typeOf(q) === "multiple", text: false, match, typed: "", options, selected, picks };
  }
  item.right = item.answered && isRight(item);
  return item;
}

// Rebuilds the quiz state from a save; returns false if it does not fit the questions.
function restore(data) {
  const seen = new Set();
  const restored = [];
  for (const s of data.items) {
    const item = seen.has(s.o) ? null : itemFromSave(s, questions[s.o]);
    if (!item) return false;
    seen.add(s.o);
    restored.push(item);
  }
  items = restored;
  saveStars();
  if (items.every((it) => it.out)) items.forEach((it) => (it.out = false));
  index = Math.min(Math.max(0, Number(data.index) || 0), items.length - 1);
  if (items[index].out) index = stepFrom(-1, 1);
  finished = Boolean(data.finished);
  setElapsed(Number.isFinite(data.elapsed) ? data.elapsed * 1000 : 0);
  setShuffleBoxes(data.shuffled !== false);
  // Saves made before the range existed only leave questions out for a "wrong answers again" round.
  rangeNow = validRange(data.r) ? [...data.r] : null;
  syncRange(rangeNow);
  // Transfer links and older saves carry no topic settings: all topics, grouping as it was.
  if (typeof data.g === "boolean") setGroupBoxes(data.g);
  topicsNow = validTopics(data.tp) ? [...data.tp].sort((a, b) => a - b) : null;
  syncTopics(topicsNow);
  beginItems();
  return true;
}

// Answered / correct counts of a save, scored with the same rule as the quiz.
function savedStats(saved, list) {
  const round = saved.items.filter((s) => !s.x).map((s) => itemFromSave(s, list[s.o])).filter(Boolean);
  return { answered: round.filter((it) => it.answered).length, right: round.filter((it) => it.right).length };
}

// Launch screen of a quiz: continue (only with a local save), start new or import.
function askResume(saved) {
  fillRange(saved && "r" in saved ? saved.r : undefined);
  fillTopics(saved ? saved.tp || null : undefined);
  el.groupOn.checked = saved && typeof saved.g === "boolean" ? saved.g : grouped;
  el.resumeShuffle.checked = saved ? saved.shuffled !== false : el.shuffleBox.checked;
  el.resumeContinue.hidden = !saved;
  el.resumeTitle.textContent = t(saved ? "quiz.resume.title" : "quiz.resume.titleNew");
  if (saved) {
    const { answered, right } = savedStats(saved, questions);
    const date = new Date(Number(saved.savedAt) || Date.now()).toLocaleString(
      window.i18n.lang === "hu" ? "hu-HU" : "en-GB",
      { dateStyle: "medium", timeStyle: "short" },
    );
    el.resumeInfo.textContent = t(saved.finished ? "quiz.resume.infoDone" : "quiz.resume.info", {
      title: setTitle || t("quiz.title"),
      answered,
      total: saved.items.filter((it) => !it.x).length,
      right,
      date,
    });
  } else {
    el.resumeInfo.textContent = t("quiz.resume.infoNew", { title: setTitle || t("quiz.title"), total: questions.length });
  }
  el.resumeContinue.classList.toggle("launch-primary", Boolean(saved));
  el.resumeNew.classList.toggle("launch-primary", !saved);
  el.importBox.hidden = true;
  el.resumeImport.setAttribute("aria-expanded", "false");
  el.importError.textContent = "";
  el.importInput.value = "";
  show("resume");
  updateTitle();
}

/* ---------- format prompt for AI tools ---------- */

const FORMAT_PROMPT = {
  en: `Convert the quiz questions below into JSON for a multiple-choice practice quiz.

Output ONLY the JSON, with no explanation and no Markdown code fences, in exactly this format:

{
  "title": "Name of the quiz",
  "questions": [
    {
      "category": "Topic (optional)",
      "type": "single",
      "question": "Question text",
      "options": ["Answer A", "Answer B", "Answer C", "Answer D"],
      "answer": [1],
      "explanation": "Short explanation (optional)"
    }
  ]
}

Rules:
- "type" is "single" if exactly one option is correct, "multiple" if more than one can be correct.
- "answer" is ALWAYS an array of the correct options' positions, counted from 0 (first option = 0). Example: if the 2nd and 4th options are correct, "answer": [1, 3].
- Keep the original language and wording of the questions and answers. Do not translate or shorten them.
- Leave out the answer letters/numbers (like "a)", "B.", "1.") from the option texts.
- Every question needs at least 2 options and at least 1 correct answer.
- For questions answered by typing (e.g. vocabulary), use "type": "text", leave out "options", and give the accepted answer text(s) in "answer", e.g. "answer": ["switch"]. The typed answer must match exactly. An answer written as "main (alternative)" accepts either form.
- For matching questions (pair each item on the left with one on the right), use "type": "match", put the left-hand items in "rows", the right-hand items in "options", and in "answer" give for each row the position of its correct option, e.g. "rows": ["dog", "cat"], "options": ["meow", "woof"], "answer": [1, 0].
- "category" and "explanation" are optional: include them only if the source has topics or explanations. Do not invent explanations.
- If the correct answer of a question is not marked in the source, do not guess: skip that question and list the skipped questions after the JSON, separated by a line containing only ---.
- The output must be valid JSON: double quotes, no trailing commas, no comments.

Here are the questions and answers:

`,
  hu: `Alakítsd át az alábbi kvízkérdéseket JSON formátumba egy feleletválasztós gyakorló kvízhez.

KIZÁRÓLAG a JSON-t add vissza, magyarázat és Markdown kódblokk nélkül, pontosan ebben a formátumban:

{
  "title": "A kvíz neve",
  "questions": [
    {
      "category": "Téma (nem kötelező)",
      "type": "single",
      "question": "A kérdés szövege",
      "options": ["A válasz", "B válasz", "C válasz", "D válasz"],
      "answer": [1],
      "explanation": "Rövid magyarázat (nem kötelező)"
    }
  ]
}

Szabályok:
- A "type" értéke "single", ha pontosan egy válasz helyes, és "multiple", ha több is lehet helyes.
- Az "answer" MINDIG egy tömb, a helyes válaszok sorszámaival, 0-tól számolva (első válasz = 0). Például ha a 2. és a 4. válasz helyes: "answer": [1, 3].
- A kérdések és válaszok szövegét az eredeti nyelven és szó szerint hagyd meg, ne fordítsd le és ne rövidítsd.
- A válaszok elejéről hagyd el a betűjeleket és sorszámokat (pl. "a)", "B.", "1.").
- Minden kérdésnek legalább 2 válaszlehetősége és legalább 1 helyes válasza legyen.
- Beírós kérdésnél (pl. szójegyzék) legyen "type": "text", maradjon el az "options", és az "answer" a helyes válasz szövege(i), pl. "answer": ["switch"]. A beírt válasznak pontosan egyeznie kell. A "fő alak (alternatíva)" formában megadott választ mindkét alakban elfogadja.
- Párosítós kérdésnél (bal oldali fogalmakhoz kell a jobb oldaliakat párosítani) legyen "type": "match", a bal oldali elemek a "rows", a jobb oldaliak az "options" tömbbe kerüljenek, az "answer" pedig soronként a helyes válasz sorszáma, pl. "rows": ["kutya", "macska"], "options": ["miaú", "vau"], "answer": [1, 0].
- A "category" és az "explanation" nem kötelező: csak akkor add meg, ha a forrásban van téma vagy magyarázat. Magyarázatot ne találj ki.
- Ha egy kérdésnél nincs megjelölve a helyes válasz, ne tippelj: hagyd ki a kérdést, és a JSON után, egy csak ----t tartalmazó sor után sorold fel a kihagyott kérdéseket.
- A kimenet érvényes JSON legyen: dupla idézőjelek, nincs felesleges vessző, nincsenek megjegyzések.

Itt vannak a kérdések és a válaszok:

`,
};

const promptText = document.getElementById("prompt-text");
const promptCopy = document.getElementById("prompt-copy");
const promptCopied = document.getElementById("prompt-copied");

function renderPrompt() {
  promptText.textContent = FORMAT_PROMPT[window.i18n.lang] || FORMAT_PROMPT.en;
  promptCopied.textContent = "";
}

const copyTimers = new Map();

// Shows a short message on a copy button itself, then puts its label back.
function flashCopy(button, doneKey, labelKey) {
  clearTimeout(copyTimers.get(button));
  button.textContent = t(doneKey);
  button.classList.add("copied");
  copyTimers.set(
    button,
    setTimeout(() => {
      button.textContent = t(labelKey);
      button.classList.remove("copied");
    }, 1800),
  );
}

promptCopy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(promptText.textContent);
    flashCopy(promptCopy, "quiz.prompt.copied", "quiz.prompt.copy");
  } catch {
    // Clipboard API blocked (e.g. no HTTPS): select the text so it can be copied by hand.
    const range = document.createRange();
    range.selectNodeContents(promptText);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    promptCopied.textContent = t("quiz.prompt.copyFailed");
  }
});

renderPrompt();

/* ---------- events ---------- */

el.check.addEventListener("click", submit);
el.prev.addEventListener("click", goPrev);
el.next.addEventListener("click", goNext);
el.finish.addEventListener("click", showResult);
el.change.addEventListener("click", showStart);
el.resumeBack.addEventListener("click", showStart);
el.backLink.addEventListener("click", (e) => {
  if (view === "start") return; // normal link to the tools page
  e.preventDefault();
  showStart();
});
function backToQuiz() {
  finished = false;
  save();
  showQuiz();
}

el.back.addEventListener("click", backToQuiz);
el.resumeContinue.addEventListener("click", () => {
  const saved = loadSave();
  const wantRange = rangeDirty ? { ...rangePref } : null;
  const wantTopics = topicsDirty ? [...topicPref] : null;
  const wantShuffle = el.resumeShuffle.checked;
  const wantGroup = el.groupOn.checked;
  if (saved && restore(saved)) {
    // Settings changed on the launch screen apply to the continued attempt too.
    if (wantRange) {
      rangePref = wantRange;
      paintRange();
      saveRange();
    }
    if (wantTopics) {
      topicPref = wantTopics;
      paintTopics();
      saveTopics();
    }
    if (wantRange || wantTopics) applyRange();
    const newOrder = wantShuffle !== shuffled || wantGroup !== grouped;
    if (newOrder) {
      setShuffleBoxes(wantShuffle);
      setGroupBoxes(wantGroup);
      reorder();
    }
    if (wantRange || wantTopics || newOrder) save();
    if (finished) showResult();
    else showQuiz();
  } else startQuiz();
});
el.resumeNew.addEventListener("click", () => (loadSave() ? confirmRestart() : startQuiz()));
el.restart.addEventListener("click", () => confirmRestart());
el.navRestart.addEventListener("click", () => confirmRestart());

/* ---------- restart confirmation ---------- */

let confirmAction = null;

// Opens the confirmation dialog; `keys` names the i18n texts, `action` runs on yes.
function askConfirm(keys, action) {
  confirmAction = action;
  el.confirmTitle.textContent = t(keys.title);
  el.confirmText.textContent = t(keys.text);
  el.confirmYes.textContent = t(keys.yes);
  el.confirm.showModal();
  el.confirmNo.focus();
}

function confirmRestart() {
  askConfirm({ title: "quiz.confirm.title", text: "quiz.confirm.text", yes: "quiz.confirm.yes" }, startQuiz);
}

el.confirmNo.addEventListener("click", () => el.confirm.close());
el.confirmYes.addEventListener("click", () => {
  el.confirm.close();
  const action = confirmAction;
  confirmAction = null;
  if (action) action();
});
// Click on the dark backdrop closes the dialog.
el.confirm.addEventListener("click", (e) => {
  if (e.target === el.confirm) el.confirm.close();
});

/* ---------- shuffle on/off while playing ---------- */

// All shuffle switches (quiz list, launch screen, navigator) show the same mode.
function setShuffleBoxes(on) {
  shuffled = on;
  el.shuffleBox.checked = el.resumeShuffle.checked = el.liveShuffle.checked = on;
}

// Switches the running quiz between shuffled and original order.
function setShuffle(on) {
  setShuffleBoxes(on);
  reorder();
}

el.liveShuffle.addEventListener("change", () => {
  if (!items.length) return;
  setShuffle(el.liveShuffle.checked);
  showQuiz();
  save();
  el.liveShuffle.blur(); // give the keyboard back to the quiz
});
el.resumeShuffle.addEventListener("change", () => (el.shuffleBox.checked = el.resumeShuffle.checked));
el.reviewOpen.addEventListener("click", () => goTo(byOrig[reviewOrig]));

/* ---------- keyboard ---------- */
// 1-9: pick answer (toggle on multiple choice) · Enter: check, then next
// Backspace / ←: previous · →: next · Ctrl+Enter: finish · Esc: step back
// C: star · S: shuffle on/off · E: export · R: start over (asks first)

function pickByKey(n) {
  const item = items[index];
  if (!item || item.answered || item.text) return;
  if (item.match) {
    el.options.querySelectorAll("select")[n]?.focus();
    return;
  }
  const button = el.options.children[n];
  if (button) button.click();
}

document.addEventListener("keydown", (e) => {
  if (e.target.closest('textarea, select, input:not([type="checkbox"]):not([type="file"])')) return;
  if (e.altKey || e.metaKey) return;
  if (el.confirm.open || el.transfer.open) return; // dialogs handle their own keys (Esc closes them)

  if (e.key === "Escape") {
    if (view === "result") {
      e.preventDefault();
      backToQuiz();
    } else if (view === "quiz" || view === "resume") {
      e.preventDefault();
      showStart();
    } else if (view === "start") {
      e.preventDefault();
      location.href = "../../pages/tools.html";
    }
    return;
  }

  if ((view === "quiz" || view === "result") && !e.ctrlKey && !e.shiftKey) {
    const key = e.key.toLowerCase();
    if (key === "e") {
      e.preventDefault();
      openTransfer();
      return;
    }
    if (key === "r") {
      e.preventDefault();
      confirmRestart();
      return;
    }
  }

  if (view !== "quiz") return;
  const item = items[index];

  if (e.key === "Enter" && e.ctrlKey) {
    e.preventDefault();
    showResult();
    return;
  }
  if (e.ctrlKey) return;
  // Enter / Space on a focused control outside the answers presses that control.
  if ((e.key === "Enter" || e.key === " ") && e.target.closest("button, a, input") && !e.target.closest("#options")) return;

  if (/^[1-9]$/.test(e.key)) {
    e.preventDefault();
    pickByKey(Number(e.key) - 1);
  } else if (e.key === "c" || e.key === "C") {
    e.preventDefault();
    toggleStar();
  } else if (e.key === "s" || e.key === "S") {
    e.preventDefault();
    el.liveShuffle.checked = !el.liveShuffle.checked;
    el.liveShuffle.dispatchEvent(new Event("change"));
  } else if (e.key === " " || e.code === "Space") {
    e.preventDefault(); // no page scroll / no click on the focused button
  } else if (e.key === "Enter") {
    e.preventDefault();
    // Enter checks a multiple-choice question first, the next Enter moves on.
    if ((item.multi || item.match) && !item.answered && canCheck(item)) submit();
    else goNext();
  } else if (e.key === "Backspace" || e.key === "ArrowLeft") {
    e.preventDefault();
    goPrev();
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    if (stepFrom(index, 1) >= 0) goNext();
  }
});

// Key hint on one line, each key in its own span so they can alternate colours.
function renderKeys() {
  el.kbdHint.replaceChildren(...t("quiz.keys").split("\n").map((text) => {
    const span = document.createElement("span");
    span.textContent = text;
    return span;
  }));
}
renderKeys();

// Re-draw the visible texts when the language is switched.
document.addEventListener("langchange", () => {
  renderKeys();
  updateTitle();
  if (view === "quiz") render();
  if (view === "result") {
    const keep = reviewOrig;
    showResult();
    showReview(keep);
  }
  renderPrompt();
  if (topicNames.length) paintTopics();
  if (view === "start") loadPresetList();
  if (view === "resume") {
    const open = !el.importBox.hidden;
    askResume(loadSave());
    el.importBox.hidden = !open;
  }
  if (el.transfer.open) renderTransfer();
});


/* ---------- transfer between devices (link + QR code, no server) ---------- */
// The progress is packed into bits and written as base64url after "#import=".
// Layout: version(4) finished(1) shuffled(1) count(12) index(12) key(32)
//   preset id length(6) + 6 bits per character, then for every item:
//   question number, answered(1) and, when answered: option count(5),
//   option order as a Lehmer code, picks as a bit mask. Last symbol: checksum.
// Unanswered items keep only their place; their options are reshuffled on import.
// Version 4: answered items with options get a "matching" bit; matching items store
// one pick per row (row count(5), then pick+1 per row) instead of the pick mask.
// Version 5: after the preset id, range flag(1) and, when set, first and last question.
// Version 6: after the range, the elapsed quiz time in seconds (20 bits, at most ~12 days).

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const TRANSFER_VERSION = 6; // 2 added a star bit, 3 a "left out of this round" bit, 4 matching questions, 5 the question range, 6 the elapsed time; older links still import
const MAX_ELAPSED = 2 ** 20 - 1; // seconds
const bitsFor = (n) => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));

// UTF-8 bytes of a text, cut to at most `max` bytes without splitting a character.
// encodeInto stops before a character that would not fit whole.
function utf8Prefix(text, max) {
  const buf = new Uint8Array(max);
  return buf.subarray(0, new TextEncoder().encodeInto(text, buf).written);
}

function encodeTransfer() {
  const bits = [];
  const put = (value, width) => {
    for (let b = width - 1; b >= 0; b--) bits.push(Math.floor(value / 2 ** b) % 2);
  };
  const count = items.length;
  const key = parseInt(contentKey.split(":")[1], 36) >>> 0;
  put(TRANSFER_VERSION, 4);
  put(finished ? 1 : 0, 1);
  put(shuffled ? 1 : 0, 1);
  put(count, 12);
  put(index, 12);
  put(key, 32);
  const preset = isPresetId(presetId) && presetId.length < 64 ? presetId : "";
  put(preset.length, 6);
  for (const ch of preset) put(B64.indexOf(ch), 6);
  const oBits = bitsFor(count);
  put(rangeNow ? 1 : 0, 1);
  if (rangeNow) {
    put(rangeNow[0], oBits);
    put(rangeNow[1], oBits);
  }
  put(Math.min(MAX_ELAPSED, Math.floor(elapsed() / 1000)), 20);
  for (const it of items) {
    put(it.orig, oBits);
    put(it.answered ? 1 : 0, 1);
    put(it.starred ? 1 : 0, 1);
    put(it.out ? 1 : 0, 1);
    if (!it.answered) continue;
    if (it.text) {
      // Option count 0 marks a typed answer: 1 bit right/wrong, the wrong text as UTF-8.
      put(0, 5);
      put(it.right ? 1 : 0, 1);
      if (!it.right) {
        const bytes = utf8Prefix(it.typed, 40); // keeps the QR code small
        put(bytes.length, 7);
        for (const byte of bytes) put(byte, 8);
      }
      continue;
    }
    const n = it.options.length;
    put(n, 5);
    const rest = it.options.map((o) => o.i).sort((a, b) => a - b);
    for (const op of it.options) {
      const pos = rest.indexOf(op.i);
      put(pos, bitsFor(rest.length));
      rest.splice(pos, 1);
    }
    put(it.match ? 1 : 0, 1);
    if (it.match) {
      put(it.picks.length, 5);
      for (const p of it.picks) put(p + 1, bitsFor(n + 1));
    } else {
      for (let k = 0; k < n; k++) put(it.selected.includes(k) ? 1 : 0, 1);
    }
  }
  while (bits.length % 6) bits.push(0);
  let out = "";
  let sum = 0;
  for (let i = 0; i < bits.length; i += 6) {
    const v = bits.slice(i, i + 6).reduce((acc, b) => acc * 2 + b, 0);
    sum = (sum + v) % 64;
    out += B64[v];
  }
  return out + B64[sum];
}

// Returns { key, preset, save } or null when the code is broken or does not make sense.
function decodeTransfer(code) {
  // Worst case export: 2000 typed answers, each wrong with 40 bytes of text, is about 116 000 characters.
  if (typeof code !== "string" || code.length < 2 || code.length > 120000 || !/^[\w-]+$/.test(code)) return null;
  const values = [...code].map((c) => B64.indexOf(c));
  const check = values.pop();
  if (values.reduce((a, v) => (a + v) % 64, 0) !== check) return null;
  const bits = [];
  for (const v of values) for (let b = 5; b >= 0; b--) bits.push((v >> b) & 1);
  let pos = 0;
  const get = (width) => {
    if (pos + width > bits.length) throw new Error("short");
    let v = 0;
    for (let i = 0; i < width; i++) v = v * 2 + bits[pos++];
    return v;
  };
  try {
    const version = get(4);
    if (version < 1 || version > TRANSFER_VERSION) return null;
    const fin = get(1) === 1;
    const shuf = get(1) === 1;
    const count = get(12);
    const idx = get(12);
    const key = `quiz-progress:${get(32).toString(36)}`;
    let preset = "";
    const len = get(6);
    for (let i = 0; i < len; i++) preset += B64[get(6)];
    if (!count || count > MAX_QUESTIONS || idx >= count || (preset && !isPresetId(preset))) return null;
    const oBits = bitsFor(count);
    let range;
    if (version >= 5) range = get(1) === 1 ? [get(oBits), get(oBits)] : null;
    if (range && (range[0] > range[1] || range[1] >= count)) return null;
    const secs = version >= 6 ? get(20) : undefined;
    const list = [];
    for (let k = 0; k < count; k++) {
      const o = get(oBits);
      const a = get(1) === 1;
      const star = version >= 2 && get(1) === 1;
      const out = version >= 3 && get(1) === 1;
      const push = (it) => list.push({ ...it, ...(star ? { s: true } : {}), ...(out ? { x: true } : {}) });
      if (!a) {
        push({ o, opts: [], sel: [], a: false });
        continue;
      }
      const n = get(5);
      if (n === 0) {
        if (get(1) === 1) push({ o, opts: [], a: true, ok: true });
        else {
          const len = get(7);
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) bytes[i] = get(8);
          push({ o, opts: [], a: true, ok: false, t: new TextDecoder().decode(bytes) });
        }
        continue;
      }
      if (n < 2 || n > MAX_OPTIONS) return null;
      const rest = Array.from({ length: n }, (_, i) => i);
      const opts = [];
      for (let i = 0; i < n; i++) {
        const p = get(bitsFor(rest.length));
        if (p >= rest.length) return null;
        opts.push(rest.splice(p, 1)[0]);
      }
      if (version >= 4 && get(1) === 1) {
        const rows = get(5);
        const m = [];
        for (let r = 0; r < rows; r++) m.push(get(bitsFor(n + 1)) - 1);
        if (m.some((p) => p >= n)) return null;
        push({ o, opts, sel: [], m, a: true });
        continue;
      }
      const sel = [];
      for (let i = 0; i < n; i++) if (get(1)) sel.push(i);
      push({ o, opts, sel, a: true });
    }
    if (bits.length - pos >= 6) return null; // trailing garbage
    if (!list.every((it) => validSavedItem(it, count)) || new Set(list.map((it) => it.o)).size !== count) return null;
    return {
      key,
      preset,
      save: { v: 1, savedAt: Date.now(), index: idx, finished: fin, shuffled: shuf, ...(range !== undefined ? { r: range } : {}), ...(secs !== undefined ? { elapsed: secs } : {}), items: list },
    };
  } catch {
    return null;
  }
}

// Accepts a whole link or just the code after "#import=".
function codeFrom(text) {
  const value = String(text || "").trim();
  const m = value.match(/#import=([\w-]+)/);
  return m ? m[1] : value;
}

function readImportHash() {
  if (!location.hash.startsWith("#import=")) return null;
  const data = decodeTransfer(codeFrom(location.hash));
  if (data) history.replaceState(null, "", location.pathname + location.search);
  return data;
}

function transferUrl() {
  const url = new URL(location.href);
  url.search = "";
  url.hash = `import=${encodeTransfer()}`;
  return url.href;
}

// Writes an imported save and opens it, asking first if it would replace local progress.
function offerImport(data) {
  const apply = () => {
    try {
      localStorage.setItem(saveKey, JSON.stringify(data.save));
    } catch {
      // Storage blocked: the imported state still works for this visit.
    }
    if (!restore(data.save)) {
      askResume(loadSave());
      el.importBox.hidden = false;
      el.importError.textContent = t("quiz.import.bad");
      return;
    }
    if (finished) showResult();
    else showQuiz();
  };
  if (loadSave()) {
    if (view !== "resume") askResume(loadSave());
    askConfirm({ title: "quiz.import.confirmTitle", text: "quiz.import.confirmText", yes: "quiz.import.confirmYes" }, apply);
  } else apply();
}

el.resumeImport.addEventListener("click", () => {
  const open = el.importBox.hidden;
  el.importBox.hidden = !open;
  el.resumeImport.setAttribute("aria-expanded", String(open));
  el.importError.textContent = "";
  if (open) el.importInput.focus();
});

el.importBox.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = decodeTransfer(codeFrom(el.importInput.value));
  if (!data) {
    el.importError.textContent = t("quiz.import.bad");
    return;
  }
  if (data.key !== contentKey) {
    el.importError.textContent = t("quiz.import.otherQuiz");
    return;
  }
  el.importError.textContent = "";
  offerImport(data);
});

function drawQr(text) {
  const canvas = el.qr;
  const ctx = canvas.getContext("2d");
  let qr;
  try {
    qr = window.qrcode(0, "L");
    qr.addData(text, "Byte");
    qr.make();
  } catch {
    canvas.hidden = true;
    el.qrError.hidden = false;
    return;
  }
  canvas.hidden = false;
  el.qrError.hidden = true;
  const count = qr.getModuleCount();
  const quiet = 4;
  const scale = Math.max(2, Math.floor(512 / (count + quiet * 2)));
  const size = (count + quiet * 2) * scale;
  canvas.width = size;
  canvas.height = size;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
    }
  }
}

function renderTransfer() {
  const url = transferUrl();
  el.transferLink.value = url;
  drawQr(url);
  el.transferShare.hidden = typeof navigator.share !== "function";
  el.transferCopy.textContent = t("quiz.export.copy");
  el.transferCopy.classList.remove("copied");
}

function openTransfer() {
  if (!items.length) return;
  save();
  renderTransfer();
  el.transfer.showModal();
  el.transferCopy.focus();
}

el.navExport.addEventListener("click", openTransfer);
el.resultExport.addEventListener("click", openTransfer);
el.transferClose.addEventListener("click", () => el.transfer.close());
el.transfer.addEventListener("click", (e) => {
  if (e.target === el.transfer) el.transfer.close();
});

el.transferCopy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(el.transferLink.value);
    flashCopy(el.transferCopy, "quiz.export.copied", "quiz.export.copy");
  } catch {
    el.transferLink.focus();
    el.transferLink.select();
  }
});

el.transferShare.addEventListener("click", async () => {
  try {
    await navigator.share({ title: setTitle || t("quiz.title"), url: el.transferLink.value });
  } catch {
    // Share sheet closed or not allowed: nothing to do.
  }
});
el.transferLink.addEventListener("focus", () => el.transferLink.select());

/* ---------- boot ---------- */

const requested = new URLSearchParams(location.search).get("set");
const incoming = readImportHash();
if (incoming) {
  pendingImport = incoming;
  if (incoming.preset) openPreset(incoming.preset);
  else {
    showStart();
    el.startError.textContent = t("quiz.import.needFile");
  }
} else if (location.hash.startsWith("#import=")) {
  history.replaceState(null, "", location.pathname + location.search);
  if (isPresetId(requested)) openPreset(requested);
  else showStart();
  el.startError.textContent = t("quiz.import.bad");
} else if (isPresetId(requested)) openPreset(requested);
else showStart();
