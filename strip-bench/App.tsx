import { useState } from "react";
import type { StripSettings } from "./bledom";
import { Frames } from "./Frames";
import { ScenePanel } from "./ScenePanel";
import { SettingsForm } from "./SettingsForm";
import { Viewer } from "./Viewer";
import { LabPage } from "../src/Frame";

const initial: StripSettings = {
  mode: "breathing",
  color: [124, 58, 237],
  secondColor: [0, 90, 255],
  randomColors: false,
  speed: 45,
  brightness: 80,
};

export function App() {
  const [settings, setSettings] = useState<StripSettings>(initial);
  const [showFps, setShowFps] = useState(false);

  return (
    <LabPage piece="strip-bench">
      <main id="main" className="page">
        <div className="intro">
          <h1>Strip bench</h1>
          <p>
            The Bluetooth LED strip behind my monitor, rebuilt in 3D. I wrote an OpenRGB driver for these strips; this
            page runs the same protocol code, ported to TypeScript, so every setting below shows the exact bytes the
            driver would send to the strip.
          </p>
        </div>

        <div className="bench">
          <Viewer settings={settings} showFps={showFps} />

          {/* Two sibling forms: HTML does not allow the scene form inside the settings form. */}
          <div className="controls">
            <SettingsForm
              settings={settings}
              onChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
              showFps={showFps}
              onShowFps={setShowFps}
            />
            <ScenePanel settings={settings} onLoad={setSettings} />
          </div>
          <section className="frames" aria-labelledby="frames-title">
            <h2 id="frames-title">Frames the driver sends</h2>
            <p>
              Nine bytes each, written to the strip's FFF3 characteristic over Bluetooth Low Energy. Change a setting
              and the list updates. Every frame opens with 7E and closes with EF, and the bytes that changed light up.
            </p>
            <Frames settings={settings} />
          </section>
        </div>
      </main>
    </LabPage>
  );
}
