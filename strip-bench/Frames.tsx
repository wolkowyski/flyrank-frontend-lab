import { useEffect, useRef } from "react";
import { framesFor, toHex, type StripSettings } from "./bledom";

/** The frames the driver would write for these settings, one row each. */
export function Frames({ settings }: { settings: StripSettings }) {
  const table = useRef<HTMLTableElement>(null);
  // Set after the first paint: a byte lights up when it changes, not when the page opens.
  useEffect(() => table.current?.setAttribute("data-live", ""), []);
  return (
    <table ref={table}>
      <thead>
        <tr>
          <th scope="col">Command</th>
          <th scope="col">Bytes</th>
        </tr>
      </thead>
      <tbody>
        {/* Keyed by its place in the list: "Speed 45" turning into "Speed 46" is the same frame. */}
        {framesFor(settings).map((frame, row) => (
          <tr key={row}>
            <td>{frame.label}</td>
            <td>
              <code>
                {toHex(frame.bytes)
                  .split(" ")
                  .map((byte, i, all) => (
                    // A new value is a new element, so its light plays again.
                    <span key={`${i}-${byte}`} className={i === 0 || i === all.length - 1 ? "byte byte-edge" : "byte"}>
                      {byte}
                      {i < all.length - 1 ? " " : ""}
                    </span>
                  ))}
              </code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
