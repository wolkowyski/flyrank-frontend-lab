"use client";

import { PageIntro } from "../components/PageIntro";

type ErrorScreenProps = {
  /** Server errors arrive with a generic message and a digest that matches the server log. */
  error: Error & { digest?: string };
  /** Fetches and renders the failed segment again (Next 16.3+; reset() would only re-render). */
  retry: () => void;
};

/**
 * Any screen that throws while rendering lands here, inside the app's layout, so the nav still
 * works. The error's own message is never shown: it can carry server details.
 */
export default function ErrorScreen({ error, retry }: ErrorScreenProps) {
  return (
    <div className="chat-error">
      <PageIntro title="This screen did not load">
        Something went wrong while building it. Try again, or go back to the designer.
      </PageIntro>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={retry}
          className="min-h-11 rounded-lab bg-ink px-5 py-2 font-semibold text-paper"
        >
          Try again
        </button>
        {/* A plain link on purpose: a full load leaves whatever client state broke behind. */}
        <a href="/">Go to the designer</a>
      </div>
      {error.digest && (
        <p className="mt-6 text-(length:--step--1) text-graphite">
          Reference for the server log: <code>{error.digest}</code>
        </p>
      )}
    </div>
  );
}
