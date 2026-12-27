import type { Metadata } from "next";

export const metadata: Metadata = { title: "Scenes" };

/** Only the browser knows its scenes, so the layout's client half draws them all. */
export default function ScenesPage() {
  return null;
}
