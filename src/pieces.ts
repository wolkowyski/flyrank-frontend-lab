/*
  What the lab says about itself: the index, the strip of LEDs in every bar and the notes under
  each piece all read from here, so a piece is described once.
*/

const REPO = "https://github.com/wolkowyski/flyrank-frontend-lab";
export const REPO_URL = REPO;
export const PORTFOLIO_URL = "https://wolkowyski.github.io/flyrank/";
export const CERTIFICATE_URL = "https://internship.flyrank.ai/verify/FR-D11-763AD-D9E27?first_name=Braian";
const DESIGNER_URL = "https://light-designer-rouge.vercel.app/";
const file = (path: string) => `${REPO}/blob/main/${path}`;

export interface Link {
  label: string;
  href: string;
}

export interface Assignment {
  id: string;
  week: number;
  title: string;
  summary: string;
  link: Link;
}

/** One row of the index. */
export interface Entry {
  id: string;
  week: number;
  title: string;
  summary: string;
  links: Link[];
  /** Files in src/previews, one per theme unless the piece looks the same in both, and the recording in docs/img. */
  preview: { name: string; alt: string; sameInBoth?: boolean; recording?: string };
  /** The assignments one app was built through. */
  assignments?: Assignment[];
}

export const ENTRIES: Entry[] = [
  {
    id: "toolchain",
    week: 1,
    title: "Environment and AI toolchain",
    summary:
      "This repository itself: license, a CLAUDE.md that tells an assistant the stack and the rules, and Conventional Commits from the first one.",
    links: [
      { label: "CLAUDE.md", href: file("CLAUDE.md") },
      { label: "Commit history", href: `${REPO}/commits/main/` },
      { label: "The README critique", href: file("docs/fe-01/README.md") },
    ],
    preview: {
      name: "toolchain",
      sameInBoth: true,
      alt: "Claude Code in a terminal, with three suggestions to improve the README",
    },
  },
  {
    id: "saved-scenes",
    week: 2,
    title: "Saved scenes, built twice",
    summary:
      "The same feature for the strip bench, built from a one-line prompt and again from a precise spec, each in a fresh session. The write-up compares the two diffs and names the mistakes the AI made in each.",
    links: [
      { label: "Try the saved scenes", href: "strip-bench/" },
      { label: "Workflow write-up", href: file("docs/fe-04/WORKFLOW.md") },
    ],
    preview: {
      name: "saved-scenes",
      alt: "The panel of saved scenes: a name field, and the scenes Desk glow and Night, each with Load and Delete",
    },
  },
  {
    id: "light-hunt",
    week: 3,
    title: "Light hunt",
    summary:
      "A React app built the way the mentor session showed: one small, bounded prompt at a time, each diff reviewed before the next. It hangs a wall of artworks about light from the Cleveland Museum of Art and keeps the ones you save.",
    links: [
      { label: "Open Light hunt", href: "light-hunt/" },
      { label: "Prompts and fixes", href: file("light-hunt/README.md") },
    ],
    preview: {
      name: "light-hunt",
      alt: "A dark gallery wall with artworks, each under a small brass lamp",
      recording: "hunt",
    },
  },
  {
    id: "light-designer",
    week: 3,
    title: "Light designer",
    summary:
      "The track's AI app, on Vercel from day one: describe a mood and a streaming chat answers with a light, designed by a server-side tool and shown as a scene card you can apply to the strip's preview and save. Seven of the fifteen assignments went into it.",
    links: [
      { label: "Open the light designer", href: DESIGNER_URL },
      { label: "README", href: file("light-designer/README.md") },
    ],
    preview: {
      name: "light-designer",
      alt: "A chat that answers with a scene card: its color, its mode and the frames for the strip, which is lit below",
      recording: "designer",
    },
    assignments: [
      {
        id: "skeleton",
        week: 3,
        title: "Capstone skeleton, deployed",
        summary: "Next.js with the App Router on Vercel, every screen of the spec as a route, and a health page.",
        link: { label: "Spec", href: file("light-designer/SPEC.md") },
      },
      {
        id: "streaming",
        week: 4,
        title: "Streaming AI chat interface",
        summary: "A chat that answers word by word, with Stop halfway through and the key kept on the server.",
        link: { label: "The route", href: file("light-designer/src/app/api/chat/route.ts") },
      },
      {
        id: "tools",
        week: 5,
        title: "Tool results and structured output in the UI",
        summary:
          "The model calls a tool with a checked schema, and the answer is a card with the strip's exact frames.",
        link: { label: "The tool", href: file("light-designer/src/lib/ai/tools.ts") },
      },
      {
        id: "errors",
        week: 5,
        title: "Error states, empty states, edge cases",
        summary: "No connection, a cut stream, usage limits and invalid output, each with its message and a Retry.",
        link: { label: "Break it yourself", href: `${DESIGNER_URL}?sabotage=midstream` },
      },
      {
        id: "testing",
        week: 6,
        title: "Testing pass",
        summary: "Component tests by role and label, the AI mocked, and the main flow in a real browser on every push.",
        link: { label: "The flows", href: `${REPO}/tree/main/light-designer/e2e` },
      },
      {
        id: "audit",
        week: 7,
        title: "Accessibility and performance audit",
        summary:
          "Lighthouse, WAVE, the keyboard and the NVDA screen reader against production, with the fixes applied.",
        link: { label: "Audit", href: file("light-designer/AUDIT.md") },
      },
      {
        id: "production",
        week: 8,
        title: "Production deployment and README",
        summary: "The AI route protected against abuse, and a pass in Chrome, Firefox and Safari's engine.",
        link: { label: "The limits", href: `${REPO}/blob/main/light-designer/README.md#production-hygiene-fe-11` },
      },
    ],
  },
  {
    id: "playground",
    week: 4,
    title: "Accessible components, by hand",
    summary:
      "A modal dialog, tabs and a disclosure written against the WAI-ARIA patterns with no component library, then compared line by line with shadcn/ui.",
    links: [
      { label: "Open the playground", href: "playground/" },
      { label: "What shadcn handled that I missed", href: file("playground/NOTES.md") },
    ],
    preview: {
      name: "playground",
      alt: "The dialog written by hand, open over the page, with the focus on its first field",
      recording: "playground",
    },
  },
  {
    id: "buttons",
    week: 6,
    title: "Buttons with a brain",
    summary:
      "A send button and a deploy button that show every state they pass through. You can spam them, force a failure and turn motion down without losing any feedback.",
    links: [
      { label: "Open the buttons", href: "buttons/" },
      { label: "Timing notes", href: file("buttons/README.md") },
    ],
    preview: {
      name: "buttons",
      alt: "Two buttons at work: one says Sent, the other failed and offers to retry, with the map of states of each",
      recording: "buttons",
    },
  },
  {
    id: "strip-bench",
    week: 7,
    title: "Strip bench, in 3D",
    summary:
      "The Bluetooth LED strip behind my monitor, rebuilt in the browser. Pick an effect the way my OpenRGB driver does and read the exact bytes it would send to the strip.",
    links: [
      { label: "Open the bench", href: "strip-bench/" },
      { label: "Performance notes", href: file("strip-bench/README.md") },
    ],
    preview: {
      name: "strip-bench",
      alt: "A desk in 3D with a monitor and a violet light behind it, next to the controls",
      recording: "bench",
    },
  },
  {
    id: "hero",
    week: 8,
    title: "Signature hero",
    summary:
      "A fragment shader that draws the nodes of my portfolio as light, leaning toward the cursor. It stops when nobody is looking and holds still for reduced motion.",
    links: [
      { label: "Open the hero", href: "hero/" },
      { label: "Commented shader", href: file("hero/hero.frag") },
    ],
    preview: {
      name: "hero",
      sameInBoth: true,
      alt: "The name Braian Wolkowyski on a dark page, with four linked lights: red, blue, green and violet",
      recording: "hero",
    },
  },
  {
    id: "cursada",
    week: 8,
    title: "Ship it: Cursada",
    summary:
      "The track's capstone, in a repository of its own: a study calendar built with the AI that comes with Chrome. It reads the syllabus of each subject and says what to study this week.",
    links: [
      { label: "Open Cursada", href: "https://cursada-wolkowyski.vercel.app" },
      { label: "Repository", href: "https://github.com/wolkowyski/cursada" },
    ],
    preview: {
      name: "cursada",
      sameInBoth: true,
      alt: "Cursada's main screen: what to study this week, and the subjects of the semester",
    },
  },
];

/** The fifteen assignments in the order they were delivered, each with the row that tells about it. */
export const DELIVERIES: { week: number; title: string; target: string; designer: boolean }[] = [
  "toolchain",
  "saved-scenes",
  "light-hunt",
  "skeleton",
  "playground",
  "streaming",
  "tools",
  "errors",
  "buttons",
  "testing",
  "strip-bench",
  "audit",
  "hero",
  "production",
  "cursada",
].map((id) => {
  const entry = ENTRIES.find((e) => e.id === id);
  const found = entry ?? ENTRIES.flatMap((e) => e.assignments ?? []).find((a) => a.id === id);
  if (!found) throw new Error(`No assignment called "${id}"`);
  return { week: found.week, title: found.title, target: id, designer: !entry };
});

/** The pieces that can be used, in the order of the strip: folder in the lab, or the app's address. */
export const PIECES = [
  { id: "light-hunt", name: "Light hunt", href: "light-hunt/" },
  { id: "light-designer", name: "Light designer", href: DESIGNER_URL },
  { id: "playground", name: "Accessible components", href: "playground/" },
  { id: "buttons", name: "Buttons with a brain", href: "buttons/" },
  { id: "strip-bench", name: "Strip bench", href: "strip-bench/" },
  { id: "hero", name: "Signature hero", href: "hero/" },
] as const;

export type PieceId = (typeof PIECES)[number]["id"];

export interface Notes {
  week: number;
  notes: { title: string; text: string }[];
  links: Link[];
}

/** The notes under each page of the lab. */
export const ABOUT: Record<Exclude<PieceId, "light-designer">, Notes> = {
  "light-hunt": {
    week: 3,
    notes: [
      {
        title: "The assignment",
        text: "Build a React app like the one from the mentor session, with an AI as the assistant, and show the prompts, where it helped and what I fixed by hand.",
      },
      {
        title: "How it works",
        text: "The page picks six words about light, searches the museum for all of them at once and hangs up to twenty works. A search with no answer in ten seconds counts as failed, and the rest still hang.",
      },
      {
        title: "What I learned",
        text: "The AI follows my wording even when my wording is the bug. I asked for a function that gives up if one search fails, and one slow answer would have emptied the wall. There are eight fixes like that, next to the prompt each one corrects.",
      },
    ],
    links: [
      { label: "Prompts and fixes", href: file("light-hunt/README.md") },
      { label: "Code", href: `${REPO}/tree/main/light-hunt` },
    ],
  },
  playground: {
    week: 4,
    notes: [
      {
        title: "The assignment",
        text: "Build accessible components without a library, then compare them with shadcn/ui and write down what it handled that mine did not.",
      },
      {
        title: "How it works",
        text: "While the dialog is open the rest of the page is inert: no click, key or screen reader reaches it. Tab goes around inside, Esc closes it, and the focus goes back to the button that opened it.",
      },
      {
        title: "What I learned",
        text: "Reading the library's source showed five gaps in my version. One of them: Esc threw the form away while someone was composing a word in Japanese. I fixed those five and listed the ones I left, with the reason.",
      },
    ],
    links: [
      { label: "The comparison", href: file("playground/NOTES.md") },
      { label: "Code", href: `${REPO}/tree/main/playground` },
    ],
  },
  buttons: {
    week: 6,
    notes: [
      {
        title: "The assignment",
        text: "One button, or a small set, that walks through its whole lifecycle with motion that means something.",
      },
      {
        title: "How it works",
        text: "Each button runs on a small state machine. An event that does not belong to the current state is ignored, so a second click never sends twice: it is counted and dropped.",
      },
      {
        title: "Why it moves like that",
        text: "Every duration has a reason. A press takes 90 ms because anything under 100 feels instant, and a label leaves faster than the next one arrives so the button is never empty. With reduced motion the movement goes and the states stay.",
      },
    ],
    links: [
      { label: "Every duration and its reason", href: file("buttons/README.md") },
      { label: "The state machine", href: file("buttons/machine.ts") },
    ],
  },
  "strip-bench": {
    week: 7,
    notes: [
      {
        title: "The assignment",
        text: "Ship one interactive 3D experience in the browser, responsibly.",
      },
      {
        title: "How it works",
        text: "The desk, the monitor and the 60 LEDs are boxes built in code, so there is no model to download. The 3D engine, about 190 kB, comes only when the view is about to show, and a steady color stops drawing until something changes.",
      },
      {
        title: "The saved scenes, from week 2",
        text: "An AI built that panel twice: once from a one-line prompt and once from a precise spec. The write-up compares both and names the mistakes in each.",
      },
    ],
    links: [
      { label: "Performance notes", href: file("strip-bench/README.md") },
      { label: "Workflow write-up", href: file("docs/fe-04/WORKFLOW.md") },
      { label: "My OpenRGB driver", href: "https://github.com/wolkowyski/OpenRGB_Custom" },
    ],
  },
  hero: {
    week: 8,
    notes: [
      {
        title: "The assignment",
        text: "Write a fragment shader and ship it as a full-screen hero with real content on top.",
      },
      {
        title: "How it works",
        text: "My portfolio lays out my work as the nodes of a NUMA machine. Here the four nodes are light, written from scratch in GLSL on plain WebGL2: a few kB of script instead of a 3D engine.",
      },
      {
        title: "When nobody is looking",
        text: "It stops when the tab is hidden or the lights scroll away, holds still with reduced motion, and builds itself again if the system takes the graphics card back.",
      },
    ],
    links: [
      { label: "Shader notes", href: file("hero/README.md") },
      { label: "Code", href: `${REPO}/tree/main/hero` },
    ],
  },
};
