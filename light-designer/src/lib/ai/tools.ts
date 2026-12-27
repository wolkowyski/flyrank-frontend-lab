/*
  The designer's server-side tool (FE-07): the model describes a scene, the tool turns it into the
  strip's real settings and the BLEDOM protocol frames, reusing the strip bench's port of my driver.
  The chat renders the result as a scene card, never as text.
*/
import { tool, type InferUITools, type ToolSet, type UIDataTypes, type UIMessage } from "ai";
import { z } from "zod";
import {
  BRIGHTNESS_MAX,
  crossFadeShown,
  fromHexColor,
  MODES,
  nearestPreset,
  PRESETS,
  SPEED_MAX,
  type Mode,
  type StripSettings,
} from "../../../../strip-bench/bledom";
import { toScene, type Scene } from "../scene";
import { SceneError } from "./errors";

// Both cases spelled out: the schema reaches the provider as JSON Schema, which drops the /i flag,
// and Groq then rejects an uppercase #8B0000 before the tool even runs.
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

// Small on purpose: every field is one the model can get wrong, and each has a rendering plan.
export const sceneInputSchema = z.object({
  name: z.string().trim().min(1).max(40).describe("A short name for the scene, like Warm reading"),
  mode: z
    .enum(MODES.map((m) => m.value) as [Mode, ...Mode[]])
    .describe("The strip's effect: direct is a steady color; jump7, jumpRgb and off ignore the color"),
  color: hexColor.describe("The main color as #rrggbb"),
  secondColor: hexColor.optional().describe("Only for crossFade: the color it fades to, as #rrggbb"),
  speed: z.number().int().min(0).max(SPEED_MAX).describe(`Effect speed, 0 to ${SPEED_MAX}; 0 for direct`),
  brightness: z.number().int().min(0).max(BRIGHTNESS_MAX).describe(`Brightness, 0 to ${BRIGHTNESS_MAX}`),
});

export type SceneInput = z.infer<typeof sceneInputSchema>;

const settingsFrom = (input: SceneInput): StripSettings => ({
  mode: input.mode,
  color: fromHexColor(input.color),
  secondColor: input.secondColor ? fromHexColor(input.secondColor) : [0, 0, 0],
  randomColors: false,
  speed: input.speed,
  brightness: input.brightness,
});

/** Pure, so the tool is tested without a model. Throws SceneError when the scene cannot be built. */
export function buildScene(input: SceneInput): Scene {
  if (input.mode === "crossFade" && !input.secondColor) throw new SceneError("crossFadeNeedsTwoColors");
  return toScene(input.name.trim(), settingsFrom(input));
}

/** The built-in colors an effect shows in place of the ones picked. Empty when it shows those, or takes none. */
function builtInColors(settings: StripSettings): string[] {
  switch (settings.mode) {
    case "crossFade": {
      const { from, to } = crossFadeShown(settings);
      return [from.name, to.name];
    }
    case "breathing":
    case "flashing":
      return [PRESETS[nearestPreset(settings.color)]!.name];
    default:
      return [];
  }
}

/**
 * What the model reads back from the tool: the colors on the strip, so its sentence agrees with the
 * card. Made from the input, which is checked every turn; the output comes back from the browser unchecked.
 */
export function noteForModel(input: SceneInput): string {
  const colors = builtInColors(settingsFrom(input)).join(" and ");
  const card = "The scene is on its card.";
  return colors ? `${card} Whatever colors you picked, the strip shows ${colors}: name only ${colors}.` : card;
}

export const designScene = tool({
  description:
    "Design a scene for the LED strip: its effect, colors, speed and brightness. Returns the colors the strip shows when the effect uses its own.",
  inputSchema: sceneInputSchema,
  execute: buildScene,
  toModelOutput: ({ input }) => ({ type: "text", value: noteForModel(input) }),
});

export const tools = { designScene } satisfies ToolSet;

export type DesignerMessage = UIMessage<never, UIDataTypes, InferUITools<typeof tools>>;
