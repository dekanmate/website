// Light / dark / system theme switch, remembered in localStorage.
// Loaded in <head> without defer so the saved theme is applied before the
// page is painted (no flash of the wrong theme).

(() => {
  const STORAGE_KEY = "theme";
  const THEMES = ["light", "dark", "system"];
  const ICONS = { light: "☀", dark: "☾", system: "◐" };

  function stored() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return THEMES.includes(v) ? v : "system";
    } catch {
      return "system";
    }
  }

  let theme = stored();

  function apply() {
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    for (const button of document.querySelectorAll(".theme-switch button")) {
      button.setAttribute("aria-pressed", String(button.dataset.theme === theme));
    }
  }

  function set(next) {
    if (!THEMES.includes(next)) return;
    theme = next;
    try {
      if (theme === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage blocked: the choice lasts for this page only.
    }
    apply();
  }

  apply();

  function mountSwitch() {
    const header = document.querySelector("header");
    if (!header || header.querySelector(".theme-switch")) return;
    let controls = header.querySelector(".header-controls");
    if (!controls) {
      controls = document.createElement("div");
      controls.className = "header-controls";
      header.append(controls);
    }
    const box = document.createElement("div");
    box.className = "switch theme-switch";
    box.setAttribute("role", "group");
    box.dataset.i18nAriaLabel = "theme.label";
    for (const name of THEMES) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.theme = name;
      button.textContent = ICONS[name];
      button.dataset.i18nTitle = `theme.${name}`;
      button.dataset.i18nAriaLabel = `theme.${name}`;
      button.addEventListener("click", () => set(name));
      box.append(button);
    }
    controls.append(box);
    apply();
    window.i18n?.apply();
  }

  window.theme = { set, get current() { return theme; } };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountSwitch);
  else mountSwitch();
})();
