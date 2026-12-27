import { useEffect, useState } from "react";

const KEYS: { keys: string[]; where: string; does: string }[] = [
  { keys: ["Tab"], where: "Tabs", does: "Moves from the selected tab straight into its panel" },
  { keys: ["←", "→"], where: "Tabs", does: "Selects the previous or next tab, wrapping at the ends" },
  { keys: ["Home", "End"], where: "Tabs", does: "Selects the first or last tab" },
  { keys: ["Enter", "Space"], where: "Disclosure", does: "Shows or hides the section" },
  { keys: ["Tab", "Shift Tab"], where: "Dialog", does: "Cycles through the dialog's controls and never leaves it" },
  { keys: ["Esc"], where: "Dialog", does: "Closes it and puts focus back on the button that opened it" },
];

/** What the table calls the key of an event. */
const NAMES: Record<string, string> = { ArrowLeft: "←", ArrowRight: "→", " ": "Space", Escape: "Esc" };

/** The name of the key being held down, or null. */
function useHeldKey(): string | null {
  const [held, setHeld] = useState<string | null>(null);
  useEffect(() => {
    const down = ({ key, shiftKey }: KeyboardEvent) =>
      setHeld(key === "Tab" && shiftKey ? "Shift Tab" : (NAMES[key] ?? key));
    const up = () => setHeld(null);
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    // Alt+Tab leaves without a keyup.
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", up);
    };
  }, []);
  return held;
}

/** The keys each component answers to. The ones you press go down here too. */
export function KeysTable() {
  const held = useHeldKey();
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Keys</th>
          <th scope="col">In</th>
          <th scope="col">What happens</th>
        </tr>
      </thead>
      <tbody>
        {KEYS.map((row) => (
          <tr key={`${row.where}-${row.keys.join("-")}`}>
            <td>
              {row.keys.map((key, index) => (
                <span key={key}>
                  {index > 0 && " "}
                  <kbd data-held={key === held || undefined}>{key}</kbd>
                </span>
              ))}
            </td>
            <td>{row.where}</td>
            <td>{row.does}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
