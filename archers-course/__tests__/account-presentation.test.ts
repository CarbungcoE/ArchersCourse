import { describe, expect, it } from "vitest";
import { getAccountPresentation } from "../app/home/account-presentation";

describe("signed-in account presentation", () => {
  it("prefers the OAuth profile name and accepts only secure avatar URLs", () => {
    expect(getAccountPresentation({
      email: "earl@example.com",
      user_metadata: {
        full_name: "Earl Carbungco",
        avatar_url: "https://images.example.com/earl.png",
      },
    })).toEqual({
      displayName: "Earl Carbungco",
      email: "earl@example.com",
      avatarUrl: "https://images.example.com/earl.png",
    });
  });

  it("falls back to the email when profile name or avatar is unavailable", () => {
    expect(getAccountPresentation({
      email: "earl@example.com",
      user_metadata: { avatar_url: "javascript:alert(1)" },
    })).toEqual({
      displayName: "earl@example.com",
      email: "earl@example.com",
      avatarUrl: null,
    });
  });
});
