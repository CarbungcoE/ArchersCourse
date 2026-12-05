import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomeAccount from "../app/home/home-account";

function renderHomeAccount(initialRole: "admin" | "user" | "loading") {
  return renderToStaticMarkup(createElement(HomeAccount, {
    reviews: [],
    allowAnonymousPreview: true,
    initialRole,
    initialAccount: null,
    initialUserId: null,
  }));
}

describe("HomeAccount initial role rendering", () => {
  it("renders admin management in the initial markup for a verified admin", () => {
    expect(renderHomeAccount("admin")).toContain("Admin Management");
  });

  it("links admin management to the admin page", () => {
    expect(renderHomeAccount("admin")).toMatch(/<a[^>]*href="\/admin"[^>]*>.*?Admin Management/);
  });

  it("keeps admin management out of the initial markup for a regular user", () => {
    expect(renderHomeAccount("user")).not.toContain("Admin Management");
  });

  it("reserves the admin control slot while static builds verify the session", () => {
    const markup = renderHomeAccount("loading");

    expect(markup).not.toContain("Admin Management");
    expect(markup).toContain("adminRolePlaceholder");
  });
});
