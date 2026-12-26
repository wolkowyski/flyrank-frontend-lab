import { useId } from "react";
import {
  BRIGHTNESS_MAX,
  fromHexColor,
  isAnimated,
  MODES,
  nearestPreset,
  PRESETS,
  SPEED_MAX,
  toHexColor,
  type RGB,
  type StripSettings,
} from "./bledom";

interface SettingsFormProps {
  settings: StripSettings;
  onChange: (patch: Partial<StripSettings>) => void;
  showFps: boolean;
  onShowFps: (show: boolean) => void;
}

export function SettingsForm({ settings, onChange, showFps, onShowFps }: SettingsFormProps) {
  const mode = MODES.find((m) => m.value === settings.mode)!;
  return (
    <form className="settings" onSubmit={(e) => e.preventDefault()} aria-label="Strip settings">
      <fieldset className="modes">
        <legend>Effect</legend>
        {MODES.map((m) => (
          <label key={m.value}>
            <input
              type="radio"
              name="mode"
              value={m.value}
              checked={settings.mode === m.value}
              onChange={() => onChange({ mode: m.value })}
            />
            {m.label}
          </label>
        ))}
      </fieldset>

      {mode.usesColor ? (
        <div className="color-row">
          <ColorField
            label={settings.mode === "crossFade" ? "First color" : "Color"}
            value={settings.color}
            disabled={settings.randomColors}
            onChange={(color) => onChange({ color })}
          />
          {settings.mode === "crossFade" ? (
            <ColorField
              label="Second color"
              value={settings.secondColor}
              disabled={settings.randomColors}
              onChange={(secondColor) => onChange({ secondColor })}
            />
          ) : null}
        </div>
      ) : null}

      {mode.canRandomize ? (
        <label className="check">
          <input
            type="checkbox"
            checked={settings.randomColors}
            onChange={(e) => onChange({ randomColors: e.target.checked })}
          />
          Cycle the strip's built-in colors
        </label>
      ) : null}

      <ModeHints settings={settings} />

      <RangeField
        label="Speed"
        max={SPEED_MAX}
        value={settings.speed}
        disabled={!isAnimated(settings)}
        onChange={(speed) => onChange({ speed })}
      />
      <RangeField
        label="Brightness"
        max={BRIGHTNESS_MAX}
        value={settings.brightness}
        disabled={settings.mode === "off"}
        onChange={(brightness) => onChange({ brightness })}
      />
      <label className="check">
        <input type="checkbox" checked={showFps} onChange={(e) => onShowFps(e.target.checked)} />
        Show frame rate
      </label>
    </form>
  );
}

/** What the strip cannot do, said where the choice is made. */
function ModeHints({ settings }: { settings: StripSettings }) {
  const { mode, color, randomColors } = settings;
  return (
    <>
      {(mode === "breathing" || mode === "flashing") && !randomColors ? (
        <p className="hint">
          This effect runs inside the strip, which only knows seven colors. Yours becomes{" "}
          <strong>{PRESETS[nearestPreset(color)]!.name}</strong>.
        </p>
      ) : null}
      {mode === "crossFade" && !randomColors ? (
        <p className="hint">
          The strip only fades between red, green and blue, so each color snaps to its strongest channel.
        </p>
      ) : null}
      {mode === "flashing" ? (
        <p className="hint">
          The preview flashes at most 2.5 times a second, whatever the speed, to stay under the WCAG limit of three.
        </p>
      ) : null}
    </>
  );
}

interface FieldProps<T> {
  label: string;
  value: T;
  disabled: boolean;
  onChange: (value: T) => void;
}

function ColorField({ label, value, disabled, onChange }: FieldProps<RGB>) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="color"
        value={toHexColor(value)}
        disabled={disabled}
        onChange={(e) => onChange(fromHexColor(e.target.value))}
      />
    </div>
  );
}

function RangeField({ label, max, value, disabled, onChange }: FieldProps<number> & { max: number }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>
        {label} <output htmlFor={id}>{value}</output>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
