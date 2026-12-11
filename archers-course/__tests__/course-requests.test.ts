import { describe, expect, it } from "vitest";
import { describeAdminError } from "../app/admin/admin-accounts";
import { mapCourseRequestRow, webLinkOrNull } from "../app/admin/course-requests";
import { mapMyCourseRequestRow, readCourseRequest } from "../app/courses/add-course/course-request";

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
        college_id: 1, request_proof: "javascript:x", request_date: "2026-11-30", colleges: null, user_profiles: null,
    })).toEqual({
      id: 7, code: "GEARTAP", name: "Gear", collegeId: 1, info: "", proofUrl: null,
      college: "Unknown college", requestedBy: "Unknown student", requestedOn: "2026-11-30",
    });
  });

  it("shows who submitted the request", () => {
    expect(mapCourseRequestRow({
      id: 1, course_code: "X", course_name: "X", course_info: "", request_proof: "https://e.com",
        college_id: 2, request_date: "2026-11-30", colleges: { college_name: "CCS" }, user_profiles: { full_name: " Ana Cruz " },
    }).requestedBy).toBe("Ana Cruz");
  });

  it("shows messages raised by our SQL functions", () => {
    expect(describeAdminError({ code: "P0001", message: "This request has already been reviewed" }))
      .toBe("This request has already been reviewed");
  });
});

describe("student's own course requests", () => {
  it("maps the request with its status and college", () => {
    expect(mapMyCourseRequestRow({
      id: 3, course_code: "CSSWENG", course_name: "Software Engineering", college_id: 1,
      course_info: "Core course", request_proof: "https://example.com/proof", request_date: "2026-11-30",
      approval_status: "Denied", colleges: { college_name: "College of Computer Studies" },
    })).toEqual({
      id: 3, code: "CSSWENG", name: "Software Engineering", collegeId: 1,
      college: "College of Computer Studies", information: "Core course", proof: "https://example.com/proof",
      requestedOn: "2026-11-30", status: "Denied",
    });
  });
});
