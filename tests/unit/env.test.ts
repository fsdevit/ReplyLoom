import { describe, expect, it } from "vitest";
import { getMissingEnvMessage, serverEnvSchema } from "@/lib/env";

describe("environment validation", () => {
  it("uses the ReplyMosaic production domain by default", () => {
    expect(serverEnvSchema.parse({}).NEXT_PUBLIC_SITE_URL).toBe("https://replymosaic.online");
  });

  it("reports an invalid public site URL with the variable name", () => {
    const result = serverEnvSchema.safeParse({ NEXT_PUBLIC_SITE_URL: "not-a-url" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["NEXT_PUBLIC_SITE_URL"]);
    }
  });

  it("tells the operator which missing integration key to configure", () => {
    expect(getMissingEnvMessage(["OPENAI_API_KEY"])).toBe(
      "This feature is not configured yet. Add OPENAI_API_KEY to your server environment and try again.",
    );
  });
});
