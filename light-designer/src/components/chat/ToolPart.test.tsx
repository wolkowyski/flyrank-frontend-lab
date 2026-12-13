import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SCENE_ERRORS } from "../../lib/ai/errors";
import { buildScene, type Scene, type SceneInput } from "../../lib/ai/tools";
import { ToolPart, type SceneToolPart } from "./ToolPart";

const input: SceneInput = { name: "Calm breathing", mode: "breathing", color: "#0000ff", speed: 20, brightness: 35 };
const base = { type: "tool-designScene", toolCallId: "call-1" } as const;

function renderPart(part: SceneToolPart, onApply = vi.fn<(scene: Scene) => void>()) {
  render(<ToolPart part={part} applied={false} onApply={onApply} />);
  return onApply;
}

// The scene card animates its preview with requestAnimationFrame; jsdom has no matchMedia.
beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: true })));
afterEach(() => vi.unstubAllGlobals());

describe("ToolPart", () => {
  it("while the input streams, says it is designing and shows the name so far", () => {
    renderPart({ ...base, state: "input-streaming", input: { name: "Calm" } });
    expect(screen.getByText("Designing a scene")).toBeInTheDocument();
    expect(screen.getByText("“Calm”")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Scene preview, not lit yet" })).toBeInTheDocument();
  });

  it("before any input arrives, says it is choosing a name", () => {
    renderPart({ ...base, state: "input-streaming", input: undefined });
    expect(screen.getByText("Choosing a name")).toBeInTheDocument();
  });

  it("with the input complete, shows what the tool is building from", () => {
    renderPart({ ...base, state: "input-available", input });
    expect(screen.getByText("Building the frames")).toBeInTheDocument();
    expect(screen.getByText("Breathing")).toBeInTheDocument();
    expect(screen.getByText("35%")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Scene preview, #0000ff" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("with the output, renders a scene card with its frames, and Apply hands the scene over", async () => {
    const scene = buildScene(input);
    const onApply = renderPart({ ...base, state: "output-available", input, output: scene });

    expect(screen.getByText("Scene ready")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Scene preview, Calm breathing: Breathing" })).toBeInTheDocument();
    const frames = screen.getByRole("table", { name: "Protocol frames" });
    expect(within(frames).getAllByRole("row")).toHaveLength(scene.frames.length + 1);
    expect(within(frames).getByRole("rowheader", { name: "Power on" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Apply to strip" }));
    expect(onApply).toHaveBeenCalledWith(scene);
  });

  it("marks the scene that is on the strip", () => {
    render(
      <ToolPart
        part={{ ...base, state: "output-available", input, output: buildScene(input) }}
        applied
        onApply={vi.fn<(scene: Scene) => void>()}
      />,
    );
    expect(screen.getByText("On the strip now")).toBeInTheDocument();
  });

  it("on a designed failure, shows its message as an alert", () => {
    renderPart({ ...base, state: "output-error", input, errorText: SCENE_ERRORS.crossFadeNeedsTwoColors });
    expect(screen.getByText("Couldn’t build this scene")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(SCENE_ERRORS.crossFadeNeedsTwoColors);
    expect(screen.getByRole("alert")).toHaveTextContent("Asked for: Calm breathing");
  });

  it("on any other failure, shows a generic message instead of the error text", () => {
    renderPart({ ...base, state: "output-error", input: undefined, errorText: "TypeError at route.js:12" });
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong while building it. Try asking again.");
    expect(screen.queryByText(/route\.js/)).not.toBeInTheDocument();
  });

  it.each<[SceneToolPart, string]>([
    [{ ...base, state: "approval-requested", input, approval: { id: "a-1" } }, "Waiting for approval"],
    [{ ...base, state: "approval-responded", input, approval: { id: "a-1", approved: true } }, "Waiting for approval"],
    [{ ...base, state: "output-denied", input, approval: { id: "a-1", approved: false } }, "Not run"],
  ])("renders the SDK's other states plainly: $1", (part, status) => {
    renderPart(part);
    expect(screen.getByText(status)).toBeInTheDocument();
  });
});
