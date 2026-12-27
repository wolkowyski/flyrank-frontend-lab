"use client";

import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { stillPosition, type StripSettings } from "../../../strip-bench/bledom";
import { MAX_SCENES, type SavedScene } from "../../../strip-bench/scenes";
import { applyScene, useAppliedScene } from "../lib/appliedScene";
import { modeLabel, stripColor } from "../lib/preview";
import { keepScene, removeScene, sceneId, useSavedScenes } from "../lib/savedScenes";
import { sameScene, toScene } from "../lib/scene";
import { usePlayhead } from "./FadeRibbon";
import { OUTLINED, QUIET } from "./SaveScene";
import { SceneDetails } from "./SceneDetails";
import { ScenePreview } from "./ScenePreview";
import { paintLight } from "./Strip";
import { useStripClock } from "./useStripClock";

const hrefOf = (name: string) => `/scenes/${encodeURIComponent(sceneId(name))}`;

/**
 * The saved scenes as a strip with one LED each, and the chosen one below. The choice is the
 * address (/scenes/<id>, and /scenes opens the first), so a scene can be bookmarked. The layout of
 * /scenes draws this, so moving from one LED to the next keeps the strip and the focus in place.
 */
export function SavedScenes() {
  const store = useSavedScenes();
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const address = segment === null ? null : decodeURIComponent(segment);
  const [notice, setNotice] = useState<{ text: string; deleted?: SavedScene } | null>(null);
  const shelf = useRef<HTMLUListElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);

  if (!store) return <ScenesShell />;
  const { scenes, persistent } = store;
  const leaving = notice?.deleted !== undefined && sceneId(notice.deleted.name) === address;
  const selected =
    scenes.find(({ name }) => sceneId(name) === address) ?? (address === null || leaving ? scenes[0] : undefined);

  function remove(scene: SavedScene) {
    flushSync(() => {
      removeScene(scene.name);
      setNotice({ text: `Deleted ${scene.name}.`, deleted: scene });
    });
    // The pressed button went with the scene, so the focus goes to the way back.
    undoButton.current?.focus();
    if (address !== null) router.replace("/scenes", { scroll: false });
  }

  function undo({ name, settings }: SavedScene) {
    const result = keepScene(name, settings);
    if (!result.ok) return setNotice({ text: result.error });
    flushSync(() => setNotice({ text: `${name} is back.` }));
    shelf.current?.querySelector<HTMLElement>(`[href="${CSS.escape(hrefOf(name))}"]`)?.focus();
    router.replace(hrefOf(name), { scroll: false });
  }

  return (
    <div className="mt-9">
      <p className="font-semibold">
        {scenes.length} of {MAX_SCENES} saved
      </p>
      {!persistent && (
        <p className="mt-1 text-graphite">
          This browser isn’t keeping data for this page, so scenes won’t be saved between visits.
        </p>
      )}
      <LedShelf scenes={scenes} selected={selected} ref={shelf} />
      <div className="mt-3 flex min-h-11 flex-wrap items-center gap-x-3 text-(length:--step--1)">
        <output>{notice?.text}</output>
        {notice?.deleted && (
          <button ref={undoButton} type="button" className={QUIET} onClick={() => undo(notice.deleted!)}>
            Undo
          </button>
        )}
      </div>
      {selected ? (
        <SceneOnDesk key={sceneId(selected.name)} saved={selected} onDelete={() => remove(selected)} />
      ) : address !== null && !leaving ? (
        <div className="mt-4">
          <h2 className="text-(length:--step-2)">No scene here</h2>
          <p className="mt-2 max-w-(--measure)">
            There is no “{address}” in this browser. A scene stays in the browser that saved it, so its address works
            only there. <Link href="/">Describe a light</Link> to get a new one.
          </p>
        </div>
      ) : (
        <p className="mt-4">
          Nothing saved yet. <Link href="/">Describe a light</Link> and press Save scene on its card.
        </p>
      )}
    </div>
  );
}

/** The same strip with its lights off, for the server and until the browser has read its list. */
export function ScenesShell() {
  return (
    <div className="mt-9" aria-busy="true">
      <p className="font-semibold">Looking in this browser</p>
      <LedShelf scenes={[]} />
    </div>
  );
}

type LedShelfProps = { scenes: SavedScene[]; selected?: SavedScene; ref?: React.Ref<HTMLUListElement> };

function LedShelf({ scenes, selected, ref }: LedShelfProps) {
  const empty = Array.from({ length: MAX_SCENES - scenes.length }, (_, i) => scenes.length + i);
  const slot =
    "flex h-full flex-col items-center gap-2.5 px-1 py-1.5 text-center text-(length:--step--1) leading-tight";
  return (
    <ul
      ref={ref}
      aria-label="Your scenes, one per light"
      // Without scenes there is nothing to list, only a strip that is off.
      aria-hidden={scenes.length === 0 || undefined}
      className="shelf mt-3 grid grid-cols-4 gap-x-1 gap-y-3 rounded-lab bg-night px-3 pt-5 pb-4 md:grid-cols-8"
    >
      {scenes.map((scene) => (
        <li key={sceneId(scene.name)} className="min-w-0">
          <Link
            href={hrefOf(scene.name)}
            scroll={false}
            aria-current={scene === selected ? "true" : undefined}
            className={`${slot} group rounded-lab text-(--night-ink) no-underline aria-[current=true]:font-bold`}
          >
            <span className="grid size-15.5 place-items-center rounded-full border-3 border-transparent group-hover:border-[#575d58] group-aria-[current=true]:border-(--night-ink)">
              <Led settings={scene.settings} />
            </span>
            <span className="max-w-full wrap-anywhere">{scene.name}</span>
          </Link>
        </li>
      ))}
      {empty.map((place) => (
        <li key={place} aria-hidden="true" className={`${slot} text-[#a2aaa4]`}>
          <span className="grid size-15.5 place-items-center">
            <span className="shelf-led" />
          </span>
          Empty
        </li>
      ))}
    </ul>
  );
}

/** One light of the shelf, running its scene. */
function Led({ settings }: { settings: StripSettings }) {
  const light = useRef<HTMLSpanElement>(null);
  useStripClock(light, settings, (position) => {
    if (light.current) paintLight(light.current, stripColor(settings, position));
  });
  const color = stripColor(settings, stillPosition(settings));
  return (
    <span
      ref={light}
      className="shelf-led"
      data-lit={color ? "" : undefined}
      style={color ? ({ "--led": color } as React.CSSProperties) : undefined}
    />
  );
}

function SceneOnDesk({ saved, onDelete }: { saved: SavedScene; onDelete: () => void }) {
  const scene = toScene(saved.name, saved.settings);
  const applied = useAppliedScene();
  const { playhead, onStep } = usePlayhead(scene.settings);
  const titleId = `scene-${sceneId(scene.name)}`;
  return (
    <section
      aria-labelledby={titleId}
      className="tool-details mt-4 grid items-start gap-x-9 gap-y-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
    >
      <ScenePreview
        desk
        settings={scene.settings}
        label={`${scene.name} on the strip: ${modeLabel(scene.settings.mode)}`}
        onStep={onStep}
      />
      <div className="min-w-0">
        <h2 id={titleId} className="text-(length:--step-3) wrap-anywhere">
          {scene.name}
        </h2>
        <SceneDetails scene={scene} playhead={playhead} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => applyScene(scene)}
            className="min-h-11 rounded-lab bg-ink px-4 py-2 font-semibold text-paper"
          >
            Apply to strip
          </button>
          <button type="button" className={OUTLINED} aria-label={`Delete ${scene.name}`} onClick={onDelete}>
            Delete
          </button>
          {applied && sameScene(scene, applied) && (
            <p className="text-(length:--step--1) font-semibold">
              On the strip now. <Link href="/">Open the designer</Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
