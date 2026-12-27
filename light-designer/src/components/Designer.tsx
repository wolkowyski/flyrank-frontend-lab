"use client";

import { useState, type ReactNode } from "react";
import type { Scene } from "../lib/ai/tools";
import { modeLabel } from "../lib/preview";
import { Chat } from "./chat/Chat";
import { ScenePreview } from "./ScenePreview";
import { Strip } from "./Strip";

type DesignerProps = {
  /** Which engine answers (Groq or demo mode), rendered by the server at request time. */
  modelNotice: ReactNode;
};

/**
 * The designer screen's client half: the chat and the strip preview share which scene is applied.
 * The page itself stays a Server Component, and it cannot hand a function like onApplyScene to a
 * client component, so the shared state lives here.
 */
export function Designer({ modelNotice }: DesignerProps) {
  const [applied, setApplied] = useState<{ id: string; scene: Scene } | null>(null);

  return (
    // On a wide screen the strip stays beside the conversation, so Apply shows its effect where you are looking.
    <div className="mt-9 grid gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <Chat
        modelNotice={modelNotice}
        appliedSceneId={applied?.id ?? null}
        onApplyScene={(id, scene) => setApplied({ id, scene })}
      />
      <section aria-labelledby="preview" className="min-w-0 self-start lg:sticky lg:top-6">
        <h2 id="preview" className="text-(length:--step-2)">
          Preview
        </h2>
        <p className="mt-2 text-graphite" aria-live="polite">
          {applied
            ? `On the strip: ${applied.scene.name}, ${modeLabel(applied.scene.settings.mode)}.`
            : "The strip is off. Ask for a light, then press Apply to strip on its scene."}
        </p>
        <div className="mt-4">
          {applied ? (
            <ScenePreview
              key={applied.id}
              desk
              settings={applied.scene.settings}
              label={`LED strip preview, ${applied.scene.name}: ${modeLabel(applied.scene.settings.mode)}`}
            />
          ) : (
            <Strip desk color={null} label="LED strip preview, all 24 lights off" />
          )}
        </div>
      </section>
    </div>
  );
}
