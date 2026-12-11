// Site-wide Hungarian / English language switch.
// The choice is stored in localStorage; the default follows the browser language
// (Hungarian if the browser is Hungarian, otherwise English).
// Elements with data-i18n="key" get their text from the dictionary below.

(() => {
  const STORAGE_KEY = "lang";
  const LANGS = ["en", "hu"];

  const strings = {
    en: {
      "quiz.keys": "Keys: 1–9 answer · Space check · Enter or → next · Backspace or ← previous · Ctrl+Enter finish · Esc back",
      "quiz.confirm.title": "Start over?",
      "quiz.confirm.text": "Your current answers and progress in this quiz will be lost.",
      "quiz.confirm.no": "Cancel",
      "quiz.confirm.yes": "Start over",
      "quiz.prompt.title": "No JSON yet? Let an AI make one",
      "quiz.prompt.sub": "Copy this prompt into ChatGPT, Claude or any other AI, paste your questions and answers under it, and save the reply as a .json file.",
      "quiz.prompt.copy": "Copy prompt",
      "quiz.prompt.copied": "Copied!",
      "quiz.prompt.copyFailed": "Could not copy, select the text and copy it by hand.",
      "tools.tts.name": "PDF / Text to Speech",
      "tools.tts.desc": "Listen to PDFs and text read aloud.",
      "tools.soon": "coming soon",
      "quiz.resume.title": "Continue where you left off?",
      "quiz.resume.info": "You have saved progress in \"{title}\": {answered} of {total} questions answered, {right} correct. Saved {date}.",
      "quiz.resume.infoDone": "You finished \"{title}\" earlier: {right} of {total} correct. Saved {date}.",
      "quiz.resume.continue": "Continue",
      "quiz.resume.new": "Start new",
      "quiz.start.title": "Choose a quiz",
      "quiz.start.presets": "Ready-made question sets",
      "quiz.start.sub": "Pick a ready-made question set or load your own.",
      "quiz.start.drop": "Drop a JSON file here or click to choose one",
      "quiz.start.topics": "{count} topics",
      "quiz.start.saved": "In progress: {answered}/{total}",
      "quiz.start.savedDone": "Finished: {right}/{total}",
      "quiz.start.own": "Your own questions",
      "quiz.start.ownHint": "The file stays in your browser, nothing is uploaded.",
      "quiz.start.pick": "Choose JSON file…",
      "quiz.start.shuffle": "Shuffle question order",
      "quiz.start.count": "{count} questions",
      "quiz.start.badFile": "This file could not be used: {error}",
      "quiz.start.noValid": "no valid questions found",
      "quiz.start.tooBig": "the file is larger than {max}",
      "quiz.start.skipped": "{n} invalid questions were skipped.",
      "quiz.change": "Choose another quiz",
      "theme.label": "Theme",
      "theme.light": "Light",
      "theme.dark": "Dark",
      "theme.system": "System",
      "nav.home": "Home",
      "nav.portfolio": "Portfolio",
      "nav.projects": "Projects",
      "nav.tools": "Tools",
      "lang.label": "Language",
      "title.home": "dmate.dev",
      "title.portfolio": "Portfolio · dmate.dev",
      "title.projects": "Projects · dmate.dev",
      "title.tools": "Tools · dmate.dev",
      "title.quiz": "Exam practice quiz · dmate.dev",
      "home.title": "Welcome to my site",
      "home.intro": "I'm Máté. This is where my portfolio, personal projects and a few handy tools will live.",
      "portfolio.title": "Portfolio",
      "projects.title": "Projects",
      "common.soon": "Coming soon.",
      "tools.title": "Tools",
      "tools.intro": "Small tools I build for myself.",
      "tools.quiz.name": "Exam practice quiz",
      "tools.quiz.desc": "Multiple-choice practice test. Questions are loaded from a JSON file.",
      "tools.quiz.meta": "Artificial intelligence · 162 questions",
      "quiz.title": "Exam practice quiz",
      "quiz.loading": "Loading…",
      "quiz.loadError": "Could not load question set \"{set}\" ({error}).",
      "quiz.progress": "Question {n}",
      "quiz.position": "{pos} / {total}",
      "quiz.hint.single": "Single choice: pick one answer.",
      "quiz.hint.multi": "Multiple choice: select all correct answers, then press Check.",
      "quiz.check": "Check",
      "quiz.prev": "Previous",
      "quiz.next": "Next",
      "quiz.seeResults": "See results",
      "quiz.correct": "Correct!",
      "quiz.wrong": "Wrong.",
      "quiz.yourAnswer": "your answer",
      "quiz.questions": "Questions",
      "quiz.navStats": "{answered}/{total} answered · {right} ✓ · {wrong} ✗",
      "quiz.navTitle": "Question {n}: {status}",
      "quiz.finish": "Finish quiz",
      "quiz.score": "{right} / {total} correct ({percent}%)",
      "quiz.scoreDetail": "{wrong} wrong, {skipped} unanswered.",
      "quiz.back": "Back to quiz",
      "quiz.restart": "Start over",
      "quiz.legend": "Click a square to see the question. Green: correct, red: wrong, empty: unanswered. In the answers, the filled marker shows what you selected.",
      "quiz.status.correct": "Correct",
      "quiz.status.wrong": "Wrong",
      "quiz.status.skipped": "Unanswered",
      "quiz.openInQuiz": "Open in quiz",
    },
    hu: {
      "quiz.keys": "Billentyűk: 1–9 válasz · Szóköz ellenőrzés · Enter vagy → következő · Backspace vagy ← előző · Ctrl+Enter befejezés · Esc vissza",
      "quiz.confirm.title": "Biztosan újrakezded?",
      "quiz.confirm.text": "Ebben a kvízben az eddigi válaszaid és az állásod elvész.",
      "quiz.confirm.no": "Mégse",
      "quiz.confirm.yes": "Újrakezdés",
      "quiz.prompt.title": "Nincs még JSON-od? Csináltasd meg egy AI-jal",
      "quiz.prompt.sub": "Másold be ezt a promptot a ChatGPT-be, Claude-ba vagy más AI-ba, alá illeszd be a kérdéseidet és válaszaidat, a választ pedig mentsd el .json fájlként.",
      "quiz.prompt.copy": "Prompt másolása",
      "quiz.prompt.copied": "Kimásolva!",
      "quiz.prompt.copyFailed": "Nem sikerült másolni, jelöld ki a szöveget és másold kézzel.",
      "tools.tts.name": "PDF / Szövegfelolvasó",
      "tools.tts.desc": "PDF-ek és szövegek felolvasása.",
      "tools.soon": "hamarosan",
      "quiz.resume.title": "Folytatod, ahol abbahagytad?",
      "quiz.resume.info": "Van mentett állásod ebben: „{title}”. {total} kérdésből {answered} megválaszolva, {right} helyes. Mentve: {date}.",
      "quiz.resume.infoDone": "Ezt korábban befejezted: „{title}”. {total} kérdésből {right} helyes. Mentve: {date}.",
      "quiz.resume.continue": "Folytatás",
      "quiz.resume.new": "Új kezdése",
      "quiz.start.title": "Válassz kvízt",
      "quiz.start.presets": "Kész kérdéssorok",
      "quiz.start.sub": "Válassz egy kész kérdéssort, vagy töltsd be a sajátodat.",
      "quiz.start.drop": "Húzd ide a JSON fájlt, vagy kattints a kiválasztáshoz",
      "quiz.start.topics": "{count} téma",
      "quiz.start.saved": "Folyamatban: {answered}/{total}",
      "quiz.start.savedDone": "Befejezve: {right}/{total}",
      "quiz.start.own": "Saját kérdések",
      "quiz.start.ownHint": "A fájl a böngésződben marad, nem töltődik fel sehova.",
      "quiz.start.pick": "JSON fájl kiválasztása…",
      "quiz.start.shuffle": "Kérdések keverése",
      "quiz.start.count": "{count} kérdés",
      "quiz.start.badFile": "Ezt a fájlt nem tudom használni: {error}",
      "quiz.start.noValid": "nincs benne érvényes kérdés",
      "quiz.start.tooBig": "a fájl nagyobb, mint {max}",
      "quiz.start.skipped": "{n} hibás kérdést kihagytam.",
      "quiz.change": "Másik kvíz választása",
      "theme.label": "Téma",
      "theme.light": "Világos",
      "theme.dark": "Sötét",
      "theme.system": "Rendszer",
      "nav.home": "Főoldal",
      "nav.portfolio": "Portfólió",
      "nav.projects": "Projektek",
      "nav.tools": "Eszközök",
      "lang.label": "Nyelv",
      "title.home": "dmate.dev",
      "title.portfolio": "Portfólió · dmate.dev",
      "title.projects": "Projektek · dmate.dev",
      "title.tools": "Eszközök · dmate.dev",
      "title.quiz": "Vizsgagyakorló kvíz · dmate.dev",
      "home.title": "Üdv az oldalamon",
      "home.intro": "Máté vagyok. Itt lesz a portfólióm, a személyes projektjeim és néhány hasznos eszköz.",
      "portfolio.title": "Portfólió",
      "projects.title": "Projektek",
      "common.soon": "Hamarosan.",
      "tools.title": "Eszközök",
      "tools.intro": "Kis eszközök, amiket magamnak készítek.",
      "tools.quiz.name": "Vizsgagyakorló kvíz",
      "tools.quiz.desc": "Feleletválasztós gyakorló teszt. A kérdéseket JSON fájlból tölti be.",
      "tools.quiz.meta": "Mesterséges intelligencia · 162 kérdés",
      "quiz.title": "Vizsgagyakorló kvíz",
      "quiz.loading": "Betöltés…",
      "quiz.loadError": "Nem sikerült betölteni a(z) \"{set}\" kérdéssort ({error}).",
      "quiz.progress": "{n}. kérdés",
      "quiz.position": "{pos} / {total}",
      "quiz.hint.single": "Egy helyes válasz: válassz egyet.",
      "quiz.hint.multi": "Több helyes válasz is lehet: jelöld be mindet, majd nyomd meg az Ellenőrzés gombot.",
      "quiz.check": "Ellenőrzés",
      "quiz.prev": "Előző",
      "quiz.next": "Következő",
      "quiz.seeResults": "Eredmények",
      "quiz.correct": "Helyes!",
      "quiz.wrong": "Helytelen.",
      "quiz.yourAnswer": "a válaszod",
      "quiz.questions": "Kérdések",
      "quiz.navStats": "{answered}/{total} megválaszolva · {right} ✓ · {wrong} ✗",
      "quiz.navTitle": "{n}. kérdés: {status}",
      "quiz.finish": "Kvíz befejezése",
      "quiz.score": "{right} / {total} helyes ({percent}%)",
      "quiz.scoreDetail": "{wrong} helytelen, {skipped} megválaszolatlan.",
      "quiz.back": "Vissza a kvízhez",
      "quiz.restart": "Újrakezdés",
      "quiz.legend": "Kattints egy négyzetre a kérdés megtekintéséhez. Zöld: helyes, piros: helytelen, üres: megválaszolatlan. A válaszoknál a kitöltött jelölő mutatja, mit jelöltél.",
      "quiz.status.correct": "Helyes",
      "quiz.status.wrong": "Helytelen",
      "quiz.status.skipped": "Megválaszolatlan",
      "quiz.openInQuiz": "Megnyitás a kvízben",
    },
  };

  function stored() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return LANGS.includes(v) ? v : null;
    } catch {
      return null;
    }
  }

  function browserDefault() {
    const list = navigator.languages?.length ? navigator.languages : [navigator.language || "en"];
    return list[0].toLowerCase().startsWith("hu") ? "hu" : "en";
  }

  let lang = stored() || browserDefault();
  document.documentElement.lang = lang;

  function t(key, vars = {}) {
    const text = strings[lang][key] ?? strings.en[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? String(vars[name]) : `{${name}}`));
  }

  function apply() {
    document.documentElement.lang = lang;
    for (const node of document.querySelectorAll("[data-i18n]")) {
      node.textContent = t(node.dataset.i18n);
    }
    for (const node of document.querySelectorAll("[data-i18n-title]")) {
      node.title = t(node.dataset.i18nTitle);
    }
    for (const node of document.querySelectorAll("[data-i18n-aria-label]")) {
      node.setAttribute("aria-label", t(node.dataset.i18nAriaLabel));
    }
    for (const button of document.querySelectorAll(".lang-switch button")) {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    }
  }

  function set(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage can be blocked (private mode); the choice then lasts for this page only.
    }
    apply();
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang } }));
  }

  // Adds the HU / EN switch to the header.
  function mountSwitch() {
    const header = document.querySelector("header");
    if (!header || header.querySelector(".lang-switch")) return;
    let controls = header.querySelector(".header-controls");
    if (!controls) {
      controls = document.createElement("div");
      controls.className = "header-controls";
      header.append(controls);
    }
    const box = document.createElement("div");
    box.className = "switch lang-switch";
    box.setAttribute("role", "group");
    box.dataset.i18nAriaLabel = "lang.label";
    for (const code of ["hu", "en"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.lang = code;
      button.textContent = code.toUpperCase();
      button.addEventListener("click", () => set(code));
      box.append(button);
    }
    controls.prepend(box);
  }

  window.i18n = { t, set, apply, get lang() { return lang; } };

  function init() {
    mountSwitch();
    apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
