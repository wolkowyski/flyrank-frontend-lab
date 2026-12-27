import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { FadeRibbon, usePlayhead } from "./FadeRibbon";
import { ScenePreview } from "./ScenePreview";

const sunset: StripSettings = {
  mode: "crossFade",
  color: [255, 122, 60],
  secondColor: [123, 77, 255],
  randomColors: false,
  speed: 50,
  brightness: 100,
};

describe("FadeRibbon", () => {
  it("shows the two colors asked for next to the two the strip really fades between", () => {
    render(<FadeRibbon settings={sunset} />);
    expect(screen.getByText("#ff7a3c to #7b4dff")).toBeInTheDocument();
    expect(screen.getByText("Red to blue")).toBeInTheDocument();
    expect(
      screen.getByText("It can only fade between red, green and blue, so it takes the closest two."),
    ).toBeInTheDocument();
  });

  it("explains why two shades of one color do not stay in it", () => {
    render(<FadeRibbon settings={{ ...sunset, secondColor: [255, 40, 0] }} />);
    expect(screen.getByText("Red to green")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Both are closest to red, and it can only fade between red, green and blue, so it goes on to green.",
      ),
    ).toBeInTheDocument();
  });

  it("has nothing to explain when the strip fades between those very colors", () => {
    render(<FadeRibbon settings={{ ...sunset, color: [0, 255, 0], secondColor: [0, 0, 255] }} />);
    expect(screen.getByText("Green to blue")).toBeInTheDocument();
    expect(screen.queryByText(/It can only fade|Both are closest/)).not.toBeInTheDocument();
  });
});

describe("the playhead", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function Pair({ settings }: { settings: StripSettings }) {
    const { playhead, onStep } = usePlayhead(settings);
    return (
      <>
        <ScenePreview settings={settings} label="Strip" onStep={onStep} />
        <FadeRibbon settings={settings} playhead={playhead} />
      </>
    );
  }

  it("moves with the strip: where it stands, the lower band has the color the strip is showing", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    // Scrolled into view at once; the test setup's own observer never answers.
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private readonly callback: (entries: { isIntersecting: boolean }[]) => void) {}
        observe() {
          this.callback([{ isIntersecting: true }]);
        }
        disconnect() {}
      },
    );
    const { container } = render(<Pair settings={sunset} />);
    // Only for the eyes, so there is no role to find it by.
    const playhead = container.querySelector<HTMLElement>("[aria-hidden] > span")!;
    const strip = screen.getByRole("img", { name: "Strip" });
    // At rest it stands halfway, where the strip is blue.
    expect(playhead).toHaveStyle({ transform: "translateX(50%)" });
    expect(strip.style.getPropertyValue("--led")).toBe("rgb(0 0 255)");

    act(() => vi.advanceTimersByTime(700));
    const place = Number(/[\d.]+/.exec(playhead.style.transform)?.[0]) / 100;
    expect(place).toBeGreaterThan(0.5);
    const blue = 0.5 - 0.5 * Math.cos(2 * Math.PI * place);
    expect(strip.style.getPropertyValue("--led")).toBe(
      `rgb(${Math.round(255 * (1 - blue))} 0 ${Math.round(255 * blue)})`,
    );
  });
});
