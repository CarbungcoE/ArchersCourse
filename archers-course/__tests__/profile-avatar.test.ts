import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ProfileAvatar from "../app/home/profile-avatar";
import { getAccountPresentation } from "../app/home/account-presentation";

describe("profile avatars", () => {
  it("renders a Google image without sending a referrer", () => {
    const html = renderToStaticMarkup(createElement(ProfileAvatar, { name: "Miguel Padilla", url: "https://lh3.googleusercontent.com/photo" }));
    expect(html).toContain('src="https://lh3.googleusercontent.com/photo"');
    expect(html).toContain('referrerPolicy="no-referrer"');
  });
  it("uses initials for absent or unsafe URLs", () => {
    for (const url of [null, "javascript:alert(1)", "http://example.com/photo"]) {
      const html = renderToStaticMarkup(createElement(ProfileAvatar, { name: "Miguel Padilla", url }));
      expect(html).toContain(">MP</span>");
      expect(html).not.toContain("<img");
    }
  });
  it("tries the Google picture field if avatar_url is invalid", () => {
    expect(getAccountPresentation({ user_metadata: { avatar_url: "invalid", picture: "https://lh3.googleusercontent.com/photo" } }).avatarUrl).toBe("https://lh3.googleusercontent.com/photo");
  });
});
