import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DemoBadge } from "../app/components/demo-badge";

describe("DemoBadge", () => {
  it("renders a visible, accessibly named demo label", () => {
    expect(renderToStaticMarkup(createElement(DemoBadge))).toContain(
      '<span class="demo-badge" aria-label="Demo">Demo</span>',
    );
  });
});
