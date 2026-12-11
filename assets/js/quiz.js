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
let saveKey = "";
let finished = false;
let shuffled = true; // current question-order mode of the running quiz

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
  if (q.type === "single" || q.type === "multiple") return q.type;
  return answersOf(q).length > 1 ? "multiple" : "single";
}

// Limits for question sets, so a huge or hostile file cannot freeze the page.
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_QUESTIONS = 2000;
const MAX_OPTIONS = 20;
const MAX_TEXT = 4000; // characters per question, option, category or explanation

const isText = (v) => typeof v === "string" && v.length > 0 && v.length <= MAX_TEXT;
const isOptionalText = (v) => v === undefined || v === null || (typeof v === "string" && v.length <= MAX_TEXT);

function isValid(q) {
  return (
    q !== null &&
    typeof q === "object" &&
    !Array.isArray(q) &&
    isText(q.question) &&
    isOptionalText(q.category) &&
    isOptionalText(q.explanation) &&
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
}

function updateTitle() {
  const title = view === "start" ? "" : setTitle;
  el.title.textContent = title || t("quiz.title");
  document.title = title ? `${title} · dmate.dev` : t("title.quiz");
}

/* ---------- start screen ---------- */

async function loadPresetList() {
  el.presetList.replaceChildren();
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
        const saved = readSave(keyFor(title, valid), valid.length);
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
  setTitle = typeof data.title === "string" ? data.title.slice(0, 200) : "";
  saveKey = keyFor(setTitle, questions);
  const saved = loadSave();
  if (saved) askResume(saved);
  else startQuiz();
}

/* ---------- quiz ---------- */

function startQuiz() {
  lastShown = null;
  clearSave();
  finished = false;
  const order = questions.map((q, orig) => ({ q, orig }));
  shuffled = el.shuffleBox.checked;
  el.liveShuffle.checked = shuffled;
  const ordered = shuffled ? shuffle(order) : order;
  items = ordered.map(({ q, orig }) => {
    const answers = answersOf(q);
    return {
      q,
      orig,
      multi: typeOf(q) === "multiple",
      options: shuffle(q.options.map((text, i) => ({ text, i, isAnswer: answers.includes(i) }))),
      selected: [],
      answered: false,
      right: false,
    };
  });
  index = 0;
  beginItems();
  showQuiz();
}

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

// Builds an option row showing the answered state of an item.
function answeredOption(item, option, i) {
  const button = document.createElement("button");
  button.type = "button";
  button.disabled = true;
  button.className = item.multi ? "option multi" : "option single";
  button.textContent = option.text;
  button.prepend(optionNumber(i));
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
  if (lastShown !== item) {
    lastShown = item;
    replay(el.question.closest(".quiz-body"), "enter");
  }

  el.progress.textContent = t("quiz.progress", { n: numbers[item.orig] });
  el.category.textContent = [q.category, t("quiz.position", { pos: index + 1, total: items.length })]
    .filter(Boolean)
    .join(" · ");
  el.question.textContent = q.question;
  el.hint.textContent = t(item.multi ? "quiz.hint.multi" : "quiz.hint.single");

  el.options.replaceChildren();
  item.options.forEach((option, i) => {
    if (item.answered) {
      el.options.append(answeredOption(item, option, i));
      return;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = item.multi ? "option multi" : "option single";
    button.textContent = option.text;
    button.prepend(optionNumber(i));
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

  el.check.hidden = !item.multi || item.answered;
  el.check.disabled = item.selected.length === 0;
  el.prev.disabled = index === 0;
  el.next.textContent = t(index + 1 < items.length ? "quiz.next" : "quiz.seeResults");
  paintGrid(el.navGrid, item.orig);
  updateStats();
}

function submit() {
  const item = items[index];
  item.answered = true;
  item.right = item.options.every((o, i) => o.isAnswer === item.selected.includes(i));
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
  el.navGrid.querySelector(".current")?.scrollIntoView({ block: "nearest" });
}

/* ---------- square grids (navigator and results), in original order ---------- */

function buildGrid(grid, onPick) {
  grid.replaceChildren();
  questions.forEach((_, orig) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(numbers[orig]);
    button.addEventListener("click", () => onPick(orig));
    grid.append(button);
  });
}

function paintGrid(grid, currentOrig) {
  [...grid.children].forEach((button, orig) => {
    const status = statusOf(items[byOrig[orig]]);
    button.className = status === "skipped" ? "" : status;
    if (orig === currentOrig) button.classList.add("current");
    button.title = t("quiz.navTitle", { n: numbers[orig], status: t(`quiz.status.${status}`) });
  });
}

function updateStats() {
  const answered = items.filter((i) => i.answered).length;
  const right = items.filter((i) => i.right).length;
  el.navStats.textContent = t("quiz.navStats", {
    answered,
    total: items.length,
    right,
    wrong: answered - right,
  });
}

/* ---------- results ---------- */

function showResult() {
  finished = true;
  save();
  const answered = items.filter((i) => i.answered).length;
  const right = items.filter((i) => i.right).length;
  const percent = Math.round((right / items.length) * 100);
  el.score.textContent = t("quiz.score", { right, total: items.length, percent });
  el.scoreDetail.textContent = t("quiz.scoreDetail", {
    wrong: answered - right,
    skipped: items.length - answered,
  });

  buildGrid(el.resultGrid, (orig) => {
    showReview(orig);
    // On narrow screens the review is below the long grid: bring it into view.
    if (window.matchMedia("(max-width: 40rem)").matches) {
      el.reviewStatus.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  show("result");
  updateTitle();
  const firstWrong = questions.findIndex((_, orig) => !items[byOrig[orig]].right);
  showReview(firstWrong >= 0 ? firstWrong : 0);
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
  el.reviewOptions.replaceChildren(...item.options.map((option, k) => answeredOption(item, option, k)));
  el.reviewExplanation.textContent = item.q.explanation || "";
}

/* ---------- saved progress (localStorage) ---------- */
// One save per question set, keyed by a hash of its content, so presets and
// uploaded files are kept apart and a changed file does not reuse an old save.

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
    items: items.map((it) => ({
      o: it.orig,
      opts: it.options.map((op) => op.i),
      sel: it.selected,
      a: it.answered,
    })),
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

function loadSave() {
  return readSave(saveKey, questions.length);
}

function readSave(key, count) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (!data || typeof data !== "object" || data.v !== 1 || !Array.isArray(data.items)) return null;
    if (data.items.length !== count) return null;
    if (!data.items.every((it) => validSavedItem(it, count))) return null;
    if (!data.items.some((it) => it.a || (it.sel || []).length) && !data.index) return null;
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
  if (!it.opts.every((i) => isIndex(i, it.opts.length)) || new Set(it.opts).size !== it.opts.length) return false;
  if (it.sel !== undefined && !(Array.isArray(it.sel) && it.sel.every((k) => isIndex(k, it.opts.length)))) return false;
  return true;
}

function clearSave() {
  try {
    if (saveKey) localStorage.removeItem(saveKey);
  } catch {
    // ignore
  }
}

// Rebuilds the quiz state from a save; returns false if it does not fit the questions.
function restore(data) {
  const seen = new Set();
  const restored = [];
  for (const s of data.items) {
    const q = questions[s.o];
    if (!q || seen.has(s.o) || !Array.isArray(s.opts) || s.opts.length !== q.options.length) return false;
    seen.add(s.o);
    const answers = answersOf(q);
    const options = s.opts.map((i) => ({ text: q.options[i], i, isAnswer: answers.includes(i) }));
    if (options.some((o) => o.text === undefined)) return false;
    const selected = (Array.isArray(s.sel) ? s.sel : []).filter((k) => Number.isInteger(k) && k >= 0 && k < options.length);
    const item = { q, orig: s.o, multi: typeOf(q) === "multiple", options, selected, answered: Boolean(s.a), right: false };
    item.right = item.answered && options.every((o, k) => o.isAnswer === selected.includes(k));
    restored.push(item);
  }
  items = restored;
  index = Math.min(Math.max(0, Number(data.index) || 0), items.length - 1);
  finished = Boolean(data.finished);
  shuffled = data.shuffled !== false;
  el.liveShuffle.checked = shuffled;
  beginItems();
  return true;
}

// Answered / correct counts of a save, computed from the saved picks.
function savedStats(saved, list) {
  const answered = saved.items.filter((it) => it.a).length;
  let right = 0;
  for (const s of saved.items) {
    const q = list[s.o];
    if (!q || !s.a || !Array.isArray(s.opts)) continue;
    const answers = answersOf(q);
    const picked = (s.sel || []).map((k) => s.opts[k]);
    if (picked.length === answers.length && answers.every((a) => picked.includes(a))) right++;
  }
  return { answered, right };
}

function askResume(saved) {
  const { answered, right } = savedStats(saved, questions);
  const date = new Date(saved.savedAt).toLocaleString(window.i18n.lang === "hu" ? "hu-HU" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  el.resumeInfo.textContent = t(saved.finished ? "quiz.resume.infoDone" : "quiz.resume.info", {
    title: setTitle || t("quiz.title"),
    answered,
    total: questions.length,
    right,
    date,
  });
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

let copyTimer = 0;

// Shows a short message on the copy button itself, then puts the label back.
function flashCopy(key) {
  clearTimeout(copyTimer);
  promptCopy.textContent = t(key);
  promptCopy.classList.add("copied");
  copyTimer = setTimeout(() => {
    promptCopy.textContent = t("quiz.prompt.copy");
    promptCopy.classList.remove("copied");
  }, 1800);
}

promptCopy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(promptText.textContent);
    flashCopy("quiz.prompt.copied");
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
el.prev.addEventListener("click", () => index > 0 && goTo(index - 1));
el.next.addEventListener("click", () => (index + 1 < items.length ? goTo(index + 1) : showResult()));
el.finish.addEventListener("click", showResult);
el.change.addEventListener("click", showStart);
el.back.addEventListener("click", () => {
  finished = false;
  save();
  showQuiz();
});
el.resumeContinue.addEventListener("click", () => {
  const saved = loadSave();
  if (saved && restore(saved)) {
    if (finished) showResult();
    else showQuiz();
  } else startQuiz();
});
el.resumeNew.addEventListener("click", () => confirmRestart());
el.restart.addEventListener("click", () => confirmRestart());
el.navRestart.addEventListener("click", () => confirmRestart());

/* ---------- restart confirmation ---------- */

function confirmRestart() {
  el.confirm.showModal();
  el.confirmNo.focus();
}

el.confirmNo.addEventListener("click", () => el.confirm.close());
el.confirmYes.addEventListener("click", () => {
  el.confirm.close();
  startQuiz();
});
// Click on the dark backdrop closes the dialog.
el.confirm.addEventListener("click", (e) => {
  if (e.target === el.confirm) el.confirm.close();
});

/* ---------- shuffle on/off while playing ---------- */

el.liveShuffle.addEventListener("change", () => {
  if (!items.length) return;
  shuffled = el.liveShuffle.checked;
  el.shuffleBox.checked = shuffled;
  if (shuffled) {
    // Keep what was already shown; shuffle only the questions after the current one.
    items = [...items.slice(0, index + 1), ...shuffle(items.slice(index + 1))];
  } else {
    // Back to the original order, continuing at the first unanswered question.
    items = [...items].sort((a, b) => a.orig - b.orig);
    const firstOpen = items.findIndex((it) => !it.answered);
    index = firstOpen >= 0 ? firstOpen : items.length - 1;
  }
  byOrig = [];
  items.forEach((item, pos) => (byOrig[item.orig] = pos));
  showQuiz();
  save();
  el.liveShuffle.blur(); // give the keyboard back to the quiz
});
el.reviewOpen.addEventListener("click", () => goTo(byOrig[reviewOrig]));

/* ---------- keyboard ---------- */
// 1-9: pick answer (toggle on multiple choice) · Space: check · Enter: next
// Backspace / ←: previous · →: next · Ctrl+Enter: finish · Esc: step back

function pickByKey(n) {
  const item = items[index];
  if (!item || item.answered) return;
  const button = el.options.children[n];
  if (button) button.click();
}

document.addEventListener("keydown", (e) => {
  if (e.target.closest('textarea, select, input:not([type="checkbox"]):not([type="file"])')) return;
  if (e.altKey || e.metaKey) return;
  if (el.confirm.open) return; // the dialog handles its own keys (Esc closes it)

  if (e.key === "Escape") {
    if (view === "result") {
      e.preventDefault();
      finished = false;
      save();
      showQuiz();
    } else if (view === "quiz" || view === "resume") {
      e.preventDefault();
      showStart();
    }
    return;
  }

  if (view !== "quiz") return;
  const item = items[index];

  if (e.key === "Enter" && e.ctrlKey) {
    e.preventDefault();
    showResult();
    return;
  }
  if (e.ctrlKey) return;

  if (/^[1-9]$/.test(e.key)) {
    e.preventDefault();
    pickByKey(Number(e.key) - 1);
  } else if (e.key === " " || e.code === "Space") {
    e.preventDefault(); // no page scroll / no click on the focused button
    if (item.multi && !item.answered && item.selected.length) submit();
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (index + 1 < items.length) goTo(index + 1);
    else showResult();
  } else if (e.key === "Backspace" || e.key === "ArrowLeft") {
    e.preventDefault();
    if (index > 0) goTo(index - 1);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    if (index + 1 < items.length) goTo(index + 1);
  }
});

// Re-draw the visible texts when the language is switched.
document.addEventListener("langchange", () => {
  updateTitle();
  if (view === "quiz") render();
  if (view === "result") {
    const keep = reviewOrig;
    showResult();
    showReview(keep);
  }
  renderPrompt();
  if (view === "start") loadPresetList();
  if (view === "resume") {
    const saved = loadSave();
    if (saved) askResume(saved);
  }
});

/* ---------- boot ---------- */

const requested = new URLSearchParams(location.search).get("set");
if (isPresetId(requested)) openPreset(requested);
else showStart();
