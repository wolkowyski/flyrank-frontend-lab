"use client";

import { useEffect, useState } from "react";

// Chrome's built-in model (Gemini Nano) is reached through the Prompt API's LanguageModel global.
// https://developer.chrome.com/docs/ai/prompt-api
type Availability = "unavailable" | "downloadable" | "downloading" | "available";
type LanguageModelGlobal = { availability: () => Promise<Availability> };

const COPY: Record<Availability | "checking" | "missing", string> = {
  checking: "Checking this browser…",
  missing: "This browser has no built-in model. The designer will run in demo mode.",
  unavailable: "This browser knows the Prompt API, but the model cannot run on this device. Demo mode.",
  downloadable: "Gemini Nano can run here once Chrome downloads it.",
  downloading: "Chrome is downloading Gemini Nano.",
  available: "Gemini Nano is ready in this browser.",
};

export function BrowserAi() {
  const [state, setState] = useState<keyof typeof COPY>("checking");

  useEffect(() => {
    // Read after hydration: the server cannot know which browser will open the page.
    const model = (globalThis as { LanguageModel?: LanguageModelGlobal }).LanguageModel;
    const check = model ? model.availability() : Promise.resolve("missing" as const);
    check.then(setState, () => setState("unavailable"));
  }, []);

  return <p aria-live="polite">{COPY[state]}</p>;
}
