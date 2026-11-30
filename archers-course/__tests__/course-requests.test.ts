import { describe, expect, it } from "vitest";
import { describeAdminError } from "../app/admin/admin-accounts";
import { mapCourseRequestRow, webLinkOrNull } from "../app/admin/course-requests";
import { readCourseRequest } from "../app/courses/add-course/course-request";

describe("course request form", () => {
  it("trims fields, upper-cases the code and reads the college id", () => {
    const form = new FormData();
    form.set("code", "  st-math ");
    form.set("name", " Statistics ");
    form.set("college", "1");
    form.set("information", " Core course ");
    form.set("proof", " https://drive.google.com/x ");
    expect(readCourseRequest(form)).toEqual({
      course_code: "ST-MATH",
      course_name: "Statistics",
      college_id: 1,
      course_info: "Core course",
      request_proof: "https://drive.google.com/x",
    });
  });
});

describe("admin course requests", () => {
  it.each([
    ["https://drive.google.com/x", "https://drive.google.com/x"],
    ["HTTP://example.com", "HTTP://example.com"],
    ["javascript:alert(1)", null],
    ["data:text/html,hi", null],
  ])("only links web addresses: %s", (url, expected) => {
    expect(webLinkOrNull(url)).toBe(expected);
  });

  it("maps a request row with its college", () => {
    expect(mapCourseRequestRow({
      id: 7, course_code: "GEARTAP", course_name: "Gear", course_info: "",
      request_proof: "javascript:x", request_date: "2026-11-30", colleges: null,
    })).toEqual({
      id: 7, code: "GEARTAP", name: "Gear", info: "", proofUrl: null,
      college: "Unknown college", requestedOn: "2026-11-30",
    });
  });

  it("shows messages raised by our SQL functions", () => {
    expect(describeAdminError({ code: "P0001", message: "This request has already been reviewed" }))
      .toBe("This request has already been reviewed");
  });
});
