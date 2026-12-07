export type Outcome = "random" | "succeed" | "fail";

export interface FakeRequestOptions {
  outcome: Outcome;
  /** Chance of failure when the outcome is "random". The brief asks for 20%. */
  failureRate?: number;
  minDelayMs?: number;
  maxDelayMs?: number;
  random?: () => number;
  signal?: AbortSignal;
}

export class RequestFailed extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestFailed";
  }
}

/**
 * Stands in for a network call: waits a random time, then resolves or rejects.
 * The random source is injectable so tests can make it deterministic.
 */
export function fakeRequest({
  outcome,
  failureRate = 0.2,
  minDelayMs = 700,
  maxDelayMs = 1600,
  random = Math.random,
  signal,
}: FakeRequestOptions): Promise<void> {
  const delay = minDelayMs + random() * (maxDelayMs - minDelayMs);
  const fails = outcome === "fail" || (outcome === "random" && random() < failureRate);

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (fails) {
        reject(new RequestFailed("The server did not answer in time."));
      } else {
        resolve();
      }
    }, delay);

    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
