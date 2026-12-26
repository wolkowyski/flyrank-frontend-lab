/*
  Whether to load the 3D view on its own, ask first, or not offer it at all.
  The 3D chunk (three.js and React Three Fiber) is most of this page's weight, so it is only
  fetched when it will be useful.
*/

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export type LoadPolicy = "auto" | "ask" | "unsupported";

export interface DeviceHints {
  webgl: boolean;
  reducedMotion: boolean;
  saveData: boolean;
  /** navigator.deviceMemory in GB, when the browser reports it. */
  deviceMemory?: number;
}

export function chooseLoadPolicy({ webgl, reducedMotion, saveData, deviceMemory }: DeviceHints): LoadPolicy {
  if (!webgl) return "unsupported";
  if (reducedMotion || saveData) return "ask";
  if (deviceMemory !== undefined && deviceMemory <= 2) return "ask";
  return "auto";
}

export function readDeviceHints(): DeviceHints {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  let webgl = false;
  try {
    // WebGL2 only: three.js dropped WebGL1, and starting it there would throw.
    const probe = document.createElement("canvas").getContext("webgl2");
    webgl = probe !== null;
    probe?.getExtension("WEBGL_lose_context")?.loseContext(); // browsers allow only a few live contexts
  } catch {
    webgl = false;
  }
  return {
    webgl,
    reducedMotion: window.matchMedia(REDUCED_MOTION).matches,
    saveData: nav.connection?.saveData === true,
    deviceMemory: nav.deviceMemory,
  };
}
