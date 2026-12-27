/*
  Light and dark. The lab and my portfolio live at the same address (wolkowyski.github.io), so they
  share localStorage: this reads and writes the portfolio's own "theme" key, and whoever chose dark
  there finds the lab dark too. Without a choice, the page follows the system.
  The light designer uses this file as well, so it imports nothing.
*/
const KEY = "theme";

/** Runs inline in the head, before anything is painted, so a dark page never flashes white. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${KEY}")}catch(e){}document.documentElement.dataset.theme=t==="dark"||t==="light"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})()`;

/** The paper of each theme, for the browser's own bar on a phone. */
export const PAPER = { light: "#ecebe4", dark: "#121715" } as const;
type Theme = keyof typeof PAPER;

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");
const current = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function saved(): Theme | null {
  try {
    const theme = localStorage.getItem(KEY);
    return theme === "dark" || theme === "light" ? theme : null;
  } catch {
    return null; // Site data is blocked: the page follows the system.
  }
}

const preferred = (): Theme => saved() ?? (systemDark().matches ? "dark" : "light");

/** Tells the theme buttons on the page, and the browser's bar, which theme is on. */
export function syncTheme() {
  const theme = current();
  for (const button of document.querySelectorAll("[data-theme-button]")) {
    button.setAttribute("aria-pressed", String(theme === "dark"));
  }
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", PAPER[theme]);
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  syncTheme();
}

/** The new colors open as a circle from the button, as they do in the portfolio. */
function switchFrom(button: Element) {
  const root = document.documentElement;
  const change = () => {
    // Read here, not when the button was pressed: the change of an earlier press may still be on its way.
    const next = current() === "dark" ? "light" : "dark";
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
  const update = () => apply(preferred());
  // Another tab, of the lab or of the portfolio, changed the theme.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) update();
  };
  // Going back can show a page as it was left, without loading it, so it missed what changed since.
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) update();
  };
  const query = systemDark();
  document.addEventListener("click", onClick);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", onPageShow);
  query.addEventListener("change", update);
  syncTheme();
  return () => {
    document.removeEventListener("click", onClick);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
    query.removeEventListener("change", update);
  };
}
