"use client";

import { useEffect } from "react";
import { startTheme } from "../../../src/theme";

/** Light or dark, with the lab's own theme code: it follows the system until someone chooses. */
export function ThemeButton() {
  useEffect(startTheme, []);
  return (
    <button type="button" className="theme-button" data-theme-button aria-label="Dark mode">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g className="sun">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </g>
        <path className="moon" d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" />
      </svg>
    </button>
  );
}
