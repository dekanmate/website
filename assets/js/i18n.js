// Site-wide Hungarian / English language switch.
// The choice is stored in localStorage; the default follows the browser language
// (Hungarian if the browser is Hungarian, otherwise English).
// Elements with data-i18n="key" get their text from the dictionary below.

(() => {
  const STORAGE_KEY = "lang";
  const LANGS = ["en", "hu"];

  const strings = {
    en: {
      "quiz.keys": "Keys:\n1–9 answer\nEnter check, then next\n→ next\nBackspace or ← previous\nC star\nS shuffle\nE export\nR start over\nCtrl+Enter finish\nEsc back",
      "quiz.search": "Search questions",
      "quiz.filter.label": "Show",
      "quiz.filter.all": "All questions",
      "quiz.filter.correct": "Correct",
      "quiz.filter.wrong": "Wrong",
      "quiz.filter.skipped": "Unanswered",
      "quiz.filter.starred": "Starred",
      "quiz.filter.empty": "No matching questions.",
      "quiz.star.add": "Star this question (C)",
      "quiz.star.remove": "Remove star (C)",
      "quiz.starWrong.button": "★ Star wrong answers ({count})",
      "quiz.starWrong.done": "★ Wrong answers starred",
      "quiz.round.button": "↻ Only wrong answers again ({count})",
      "quiz.round.tag": "Wrong answers round",
      "quiz.confirm.title": "Start over?",
      "quiz.confirm.text": "Your current answers and progress in this quiz will be lost. Starred questions are kept.",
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
      "quiz.resume.back": "← Back to quiz selection",
      "quiz.toTools": "← Back to tools",
      "quiz.toSelection": "← Back to quiz selection",
      "quiz.resume.new": "Start new",
      "quiz.resume.titleNew": "How do you want to start?",
      "quiz.resume.infoNew": "\"{title}\" · {total} questions",
      "quiz.resume.continueSub": "From the progress saved in this browser",
      "quiz.resume.newSub": "A fresh attempt from the first question, starred questions are kept",
      "quiz.import.button": "Import",
      "quiz.import.sub": "Bring over progress exported on another device",
      "quiz.import.label": "Paste the transfer link or code",
      "quiz.import.go": "Import",
      "quiz.import.hint": "On the other device press Export, then scan the QR code with your phone camera, or send yourself the link.",
      "quiz.import.bad": "This transfer link or code is not valid. Copy it again in full.",
      "quiz.import.otherQuiz": "This transfer link belongs to a different quiz.",
      "quiz.import.needFile": "Transfer link received. Load the same JSON file to import the progress.",
      "quiz.import.confirmTitle": "Replace local progress?",
      "quiz.import.confirmText": "This browser already has saved progress for this quiz. Importing replaces it with the state from the other device.",
      "quiz.import.confirmYes": "Import",
      "quiz.export.button": "Export",
      "quiz.export.title": "Export progress (E)",
      "quiz.restart.title": "Start over (R)",
      "quiz.shuffle.title": "Shuffle question order (S)",
      "quiz.export.text": "Scan the code with your phone camera to continue there. To go from phone to computer, send yourself the link.",
      "quiz.export.qr": "QR code of the transfer link",
      "quiz.export.tooLong": "This progress is too large for a QR code, use the link instead.",
      "quiz.export.note": "The link carries your progress as it is now. After that the two devices continue separately.",
      "quiz.export.close": "Close",
      "quiz.export.share": "Share",
      "quiz.export.copy": "Copy link",
      "quiz.export.copied": "Copied!",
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
      "quiz.range.toggle": "Only a range of questions",
      "quiz.range.from": "From",
      "quiz.range.to": "to",
      "quiz.group.toggle": "Questions topic by topic",
      "quiz.topics.label": "Topics",
      "quiz.topics.all": "Select all",
      "quiz.topics.none": "No topic",
      "quiz.topics.summaryAll": "Topics: all {total}",
      "quiz.topics.summary": "Topics: {n} of {total}",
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
      "home.title": "Máté Dékán",
      "home.intro": "I'm a Computer Science BSc student at ELTE, mainly interested in computer networks and cybersecurity.",
      "home.thesis": "In my thesis I analyse traffic in real and simulated networks in near real time, researching how to detect anomalies such as port scans, SYN floods or congestion.",
      "home.site": "This site collects my experience, my projects and the tools I've built along the way.",
      "home.sections": "What you'll find here",
      "home.portfolio": "My experience and studies: internship work, networking and security courses, Cisco Networking Academy training.",
      "home.projects": "This is where you'll find my projects, including my network traffic analysis and anomaly detection system.",
      "home.tools": "Tools I've built myself.",
      "home.toolsMeta": "Practice quiz",
      "portfolio.title": "Portfolio",
      "projects.title": "Projects",
      "common.soon": "Coming soon.",
      "tools.title": "Tools",
      "tools.intro": "Small tools I build for myself.",
      "tools.quiz.name": "Exam practice quiz",
      "tools.quiz.desc": "Practice quiz with single, multiple choice and typed questions, from ready-made sets or your own JSON file.",
      "tools.quiz.meta": "Artificial intelligence · Telecom vocabulary · Concurrent programming",
      "quiz.title": "Exam practice quiz",
      "quiz.loading": "Loading…",
      "quiz.loadError": "Could not load question set \"{set}\" ({error}).",
      "quiz.progress": "Question {n}",
      "quiz.position": "{pos} / {total}",
      "quiz.hint.single": "Single choice: pick one answer.",
      "quiz.hint.multi": "Multiple choice: select all correct answers, then press Check or Enter.",
      "quiz.hint.text": "Type the answer exactly, then press Check or Enter.",
      "quiz.hint.match": "Matching: pick the right pair for every row, then press Check or Enter.",
      "quiz.match.choose": "Choose…",
      "quiz.typeHere": "Type your answer",
      "quiz.solution": "Correct answer:",
      "quiz.alternative": "Alternative:",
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
      "quiz.time": "Time: {time}.",
      "quiz.timer": "Time spent",
      "quiz.back": "Back to quiz",
      "quiz.restart": "Start over",
      "quiz.legend": "Click a square to see the question. Green: correct, red: wrong, empty: unanswered. In the answers, the filled marker shows what you selected.",
      "quiz.status.correct": "Correct",
      "quiz.status.wrong": "Wrong",
      "quiz.status.skipped": "Unanswered",
      "quiz.openInQuiz": "Open in quiz",
    },
    hu: {
      "quiz.keys": "Billentyűk:\n1–9 válasz\nEnter ellenőrzés, majd következő\n→ következő\nBackspace vagy ← előző\nC csillag\nS keverés\nE export\nR újrakezdés\nCtrl+Enter befejezés\nEsc vissza",
      "quiz.search": "Keresés a kérdések között",
      "quiz.filter.label": "Megjelenítés",
      "quiz.filter.all": "Összes kérdés",
      "quiz.filter.correct": "Helyesek",
      "quiz.filter.wrong": "Helytelenek",
      "quiz.filter.skipped": "Megválaszolatlanok",
      "quiz.filter.starred": "Csillagozottak",
      "quiz.filter.empty": "Nincs ilyen kérdés.",
      "quiz.star.add": "Csillagozás (C)",
      "quiz.star.remove": "Csillag levétele (C)",
      "quiz.starWrong.button": "★ Helytelenek becsillagozása ({count})",
      "quiz.starWrong.done": "★ Helytelenek becsillagozva",
      "quiz.round.button": "↻ Csak a helytelenek újra ({count})",
      "quiz.round.tag": "Helytelenek köre",
      "quiz.confirm.title": "Biztosan újrakezded?",
      "quiz.confirm.text": "Ebben a kvízben az eddigi válaszaid és az állásod elvész. A becsillagozott kérdések megmaradnak.",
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
      "quiz.resume.back": "← Vissza a kvízválasztáshoz",
      "quiz.toTools": "← Vissza az eszközökhöz",
      "quiz.toSelection": "← Vissza a kvízválasztáshoz",
      "quiz.resume.new": "Új kezdése",
      "quiz.resume.titleNew": "Hogyan kezded?",
      "quiz.resume.infoNew": "„{title}” · {total} kérdés",
      "quiz.resume.continueSub": "A böngészőben mentett állásból",
      "quiz.resume.newSub": "Új nekifutás az első kérdéstől, a becsillagozott kérdések megmaradnak",
      "quiz.import.button": "Importálás",
      "quiz.import.sub": "Másik eszközön exportált állás áthozása",
      "quiz.import.label": "Illeszd be az átviteli linket vagy kódot",
      "quiz.import.go": "Importálás",
      "quiz.import.hint": "A másik eszközön nyomd meg az Exportálás gombot, majd olvasd be a QR-kódot a telefonod kamerájával, vagy küldd el magadnak a linket.",
      "quiz.import.bad": "Ez az átviteli link vagy kód nem érvényes. Másold ki újra teljes egészében.",
      "quiz.import.otherQuiz": "Ez az átviteli link egy másik kvízhez tartozik.",
      "quiz.import.needFile": "Megjött az átviteli link. Töltsd be ugyanazt a JSON fájlt, és importálom az állást.",
      "quiz.import.confirmTitle": "Felülírod a helyi mentést?",
      "quiz.import.confirmText": "Ebben a böngészőben már van mentett állásod ehhez a kvízhez. Az importálás lecseréli a másik eszközről hozott állásra.",
      "quiz.import.confirmYes": "Importálás",
      "quiz.export.button": "Exportálás",
      "quiz.export.title": "Haladás exportálása (E)",
      "quiz.restart.title": "Újrakezdés (R)",
      "quiz.shuffle.title": "Kérdések keverése (S)",
      "quiz.export.text": "Olvasd be a kódot a telefonod kamerájával, és ott folytathatod. Telefonról gépre küldd el magadnak a linket.",
      "quiz.export.qr": "Az átviteli link QR-kódja",
      "quiz.export.tooLong": "Ez az állás túl nagy egy QR-kódhoz, használd a linket.",
      "quiz.export.note": "A link a mostani állásodat viszi át. Utána a két eszköz külön halad.",
      "quiz.export.close": "Bezárás",
      "quiz.export.share": "Megosztás",
      "quiz.export.copy": "Link másolása",
      "quiz.export.copied": "Kimásolva!",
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
      "quiz.range.toggle": "Csak egy tartomány kérdései",
      "quiz.range.from": "Ettől",
      "quiz.range.to": "eddig",
      "quiz.group.toggle": "Kérdések témakörönként",
      "quiz.topics.label": "Témakörök",
      "quiz.topics.all": "Mind kijelölése",
      "quiz.topics.none": "Téma nélkül",
      "quiz.topics.summaryAll": "Témakörök: mind a {total}",
      "quiz.topics.summary": "Témakörök: {n} / {total}",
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
      "home.title": "Dékán Máté",
      "home.intro": "Programtervező informatikus BSc hallgató vagyok az ELTE-n. Leginkább a számítógép-hálózatok és a kiberbiztonság érdekel.",
      "home.thesis": "A szakdolgozatomban valós és szimulált hálózatok forgalmát elemzem közel valós időben, és azt kutatom, hogyan lehet felismerni a rendellenes eseményeket, például a portszkennelést, a SYN floodot vagy a torlódást.",
      "home.site": "Ezen az oldalon gyűjtöm a tapasztalataimat, a projektjeimet és az út közben készült eszközeimet.",
      "home.sections": "Mit találsz itt?",
      "home.portfolio": "Tapasztalataim és tanulmányaim: gyakornoki munka, hálózatos és kiberbiztonsági tárgyak, Cisco Networking Academy képzések.",
      "home.projects": "Itt találod a projektjeimet, köztük a hálózati forgalomelemző és anomáliafelismerő rendszeremet.",
      "home.tools": "Általam készített eszközök.",
      "home.toolsMeta": "Gyakorló kvíz",
      "portfolio.title": "Portfólió",
      "projects.title": "Projektek",
      "common.soon": "Hamarosan.",
      "tools.title": "Eszközök",
      "tools.intro": "Kis eszközök, amiket magamnak készítek.",
      "tools.quiz.name": "Vizsgagyakorló kvíz",
      "tools.quiz.desc": "Gyakorló kvíz egy- és többválaszos, valamint beírós kérdésekkel, kész kérdéssorokból vagy saját JSON fájlból.",
      "tools.quiz.meta": "Mesterséges intelligencia · Telekom szójegyzék · Konkurens programozás",
      "quiz.title": "Vizsgagyakorló kvíz",
      "quiz.loading": "Betöltés…",
      "quiz.loadError": "Nem sikerült betölteni a(z) \"{set}\" kérdéssort ({error}).",
      "quiz.progress": "{n}. kérdés",
      "quiz.position": "{pos} / {total}",
      "quiz.hint.single": "Egy helyes válasz: válassz egyet.",
      "quiz.hint.multi": "Több helyes válasz is lehet: jelöld be mindet, majd nyomd meg az Ellenőrzés gombot vagy az Entert.",
      "quiz.hint.text": "Írd be a választ pontosan, majd nyomd meg az Ellenőrzés gombot vagy az Entert.",
      "quiz.hint.match": "Párosítás: minden sorhoz válaszd ki a hozzá illőt, majd nyomd meg az Ellenőrzés gombot vagy az Entert.",
      "quiz.match.choose": "Válassz…",
      "quiz.typeHere": "Írd be a válaszod",
      "quiz.solution": "Helyes válasz:",
      "quiz.alternative": "Alternatíva:",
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
      "quiz.time": "Idő: {time}.",
      "quiz.timer": "Eltelt idő",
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
    for (const node of document.querySelectorAll("[data-i18n-placeholder]")) {
      node.placeholder = t(node.dataset.i18nPlaceholder);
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
