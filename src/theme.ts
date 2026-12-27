/*
  Light and dark. The lab and my portfolio live at the same address (wolkowyski.github.io), so they
  share localStorage: this reads and writes the portfolio's own "theme" key, and whoever chose dark
  there finds the lab dark too. Without a choice, the page follows the system.
  The light designer uses this file as well, so it imports nothing.
*/
const KEY = "theme";

/** Runs inline in the head, before anything is painted, so a dark page never flashes white. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${KEY}")}catch(e){}document.documentElement.dataset.theme=t==="dark"||t==="light"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})()`;

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function saved(): string | null {
  try {
    const theme = localStorage.getItem(KEY);
    return theme === "dark" || theme === "light" ? theme : null;
  } catch {
    return null; // Site data is blocked: the page follows the system.
  }
}

/** Tells every theme button on the page which theme is on. */
export function syncThemeButtons() {
  const dark = document.documentElement.dataset.theme === "dark";
  for (const button of document.querySelectorAll("[data-theme-button]")) {
    button.setAttribute("aria-pressed", String(dark));
  }
}

function apply(theme: string) {
  document.documentElement.dataset.theme = theme;
  syncThemeButtons();
}

/** The new colors open as a circle from the button, as they do in the portfolio. */
function switchFrom(button: Element) {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  const change = () => {
    apply(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // The choice lasts for this visit only.
    }
  };
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();

  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add("theme-changing");
  const transition = document.startViewTransition(change);
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {}); // A second press skips the first transition; its theme is already on.
  void transition.finished.catch(() => {}).finally(() => root.classList.remove("theme-changing"));
}

/** Listens on the document, so it also serves the buttons React draws later. Returns how to stop. */
export function startTheme(): () => void {
  const onClick = (event: MouseEvent) => {
    const button = event.target instanceof Element ? event.target.closest("[data-theme-button]") : null;
    if (button) switchFrom(button);
  };
  const followSystem = () => {
    if (!saved()) apply(systemDark().matches ? "dark" : "light");
  };
  // Another tab, of the lab or of the portfolio, changed the theme.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) apply(saved() ?? (systemDark().matches ? "dark" : "light"));
  };
  const query = systemDark();
  document.addEventListener("click", onClick);
  window.addEventListener("storage", onStorage);
  query.addEventListener("change", followSystem);
  syncThemeButtons();
  return () => {
    document.removeEventListener("click", onClick);
    window.removeEventListener("storage", onStorage);
    query.removeEventListener("change", followSystem);
  };
}
