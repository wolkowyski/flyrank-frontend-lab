import { describe, expect, it } from "vitest";
import { readEnv } from "./env";

describe("readEnv", () => {
  it("uses the public defaults when nothing is set", () => {
    expect(readEnv({})).toEqual({
      statusRepo: "wolkowyski/flyrank-frontend-lab",
      deployment: "development",
      commit: null,
      branch: null,
      chatMode: "demo",
    });
  });

  it("answers with Groq when a key is set, and never returns the key", () => {
    const env = readEnv({ GROQ_API_KEY: "gsk_test_value" });
    expect(env.chatMode).toBe("groq");
    expect(JSON.stringify(env)).not.toContain("gsk_test_value");
  });

  it.each([{ GROQ_API_KEY: "   " }, { GROQ_API_KEY: "gsk_test_value", CHAT_MODE: "demo" }])(
    "falls back to demo mode for %j",
    (vars) => {
      expect(readEnv(vars).chatMode).toBe("demo");
    },
  );

  it("fails loudly on an unknown CHAT_MODE", () => {
    expect(() => readEnv({ CHAT_MODE: "live" })).toThrow(/CHAT_MODE/);
  });

  it("reads what Vercel sets on a preview build", () => {
    const env = readEnv({
      VERCEL_ENV: "preview",
      VERCEL_GIT_COMMIT_SHA: "abc1234def",
      VERCEL_GIT_COMMIT_REF: "feat/x",
    });
    expect(env).toMatchObject({ deployment: "preview", commit: "abc1234def", branch: "feat/x" });
  });

  it("takes another repository for the health page, trimmed", () => {
    expect(readEnv({ STATUS_REPO: " me/other-repo " }).statusRepo).toBe("me/other-repo");
  });

  it.each(["no-slash", "a/b/c", "has space/x"])("fails loudly on STATUS_REPO %j", (value) => {
    expect(() => readEnv({ STATUS_REPO: value })).toThrow(/owner\/name/);
  });

  it("fails loudly on an unknown VERCEL_ENV", () => {
    expect(() => readEnv({ VERCEL_ENV: "staging" })).toThrow(/VERCEL_ENV/);
  });
});
