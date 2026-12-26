import { useState } from "react";
import { framesFor, toHex, type StripSettings } from "./bledom";
import { ScenePanel } from "./ScenePanel";
import { SettingsForm } from "./SettingsForm";
import { Viewer } from "./Viewer";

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
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="lab-bar">
        <span className="lab-node">Frontend lab, week 7</span>
        <a href="../">All pieces</a>
      </header>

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
              and the list updates.
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Command</th>
                  <th scope="col">Bytes</th>
                </tr>
              </thead>
              <tbody>
                {framesFor(settings).map((f) => (
                  <tr key={f.label}>
                    <td>{f.label}</td>
                    <td>
                      <code>{toHex(f.bytes)}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </main>
    </>
  );
}
