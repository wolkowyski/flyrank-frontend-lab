import { useState } from "react";
import { framesFor, toHex, type StripSettings } from "./bledom";

/** The frames the driver would write for these settings, one row each. */
export function Frames({ settings }: { settings: StripSettings }) {
  const [first] = useState(settings);
  return (
    <table>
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
                    <Byte
                      key={`${i}-${byte}`}
                      value={byte}
                      edge={i === 0 || i === all.length - 1}
                      isNew={settings !== first}
                    />
                  ))}
              </code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Byte({ value, edge, isNew }: { value: string; edge: boolean; isNew: boolean }) {
  // Decided once, when the byte appears: the ones that were there when the page opened never light up.
  const [lit] = useState(isNew);
  return (
    <>
      <span className={["byte", edge && "byte-edge", lit && "byte-new"].filter(Boolean).join(" ")}>{value}</span>{" "}
    </>
  );
}
