import type { ComponentProps } from "react";

/** Stands in for next/link in component tests: outside the app there is no router to hand the click to. */
export default function Link(props: ComponentProps<"a">) {
  // oxlint-disable-next-line jsx-a11y/anchor-has-content -- the content comes in the props
  return <a {...props} />;
}
