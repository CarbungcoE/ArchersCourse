import { beforeEach, describe, expect, it, vi } from "vitest";
import { coursesForCollege, selectReviewCollege, selectReviewCourse } from "../data/review-options";
import { loadReviewOptions } from "../data/review-options.client";

const { createClient, from } = vi.hoisted(() => ({ createClient: vi.fn(), from: vi.fn() }));
vi.mock("@/utils/supabase/client", () => ({ createClient }));

const courses = [
  { id: 11, college_id: 1, course_code: "CCICOMP", course_name: "Introduction to Computing" },
  { id: 12, college_id: 1, course_code: "CCDSALG", course_name: "Data Structures" },
  { id: 21, college_id: 2, course_code: "ENG101", course_name: "Engineering" },
];
const colleges = [
  { id: 1, college_name: "Computer Studies" },
  { id: 2, college_name: "Engineering" },
  { id: 3, college_name: "College without courses" },
];

describe("linked review dropdowns", () => {
  it("initially offers all courses and filters by college ID", () => {
    expect(coursesForCollege(courses, "")).toEqual(courses);
    expect(coursesForCollege(courses, "1").map((course) => course.id)).toEqual([11, 12]);
    expect(coursesForCollege(courses, "3")).toEqual([]);
  });

  it("automatically selects the college belonging to the chosen course", () => {
    expect(selectReviewCourse(courses, "21")).toEqual({ courseId: "21", collegeId: "2" });
  });

  it("clears an incompatible course when changing colleges", () => {
    expect(selectReviewCollege(courses, { courseId: "11", collegeId: "1" }, "2"))
      .toEqual({ courseId: "", collegeId: "2" });
  });

  it("keeps a compatible course and allows clearing the college filter", () => {
    const selection = { courseId: "11", collegeId: "1" };
    expect(selectReviewCollege(courses, selection, "1")).toEqual(selection);
    expect(selectReviewCollege(courses, selection, "")).toEqual({ courseId: "11", collegeId: "" });
    expect(selection).toEqual({ courseId: "11", collegeId: "1" });
  });

  it("does not retain a missing course or courses for an empty college", () => {
    expect(selectReviewCourse(courses, "999")).toEqual({ courseId: "", collegeId: "" });
    expect(selectReviewCollege(courses, { courseId: "11", collegeId: "1" }, "3"))
      .toEqual({ courseId: "", collegeId: "3" });
  });
});

describe("database review options", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    createClient.mockReturnValue({ from });
  });

  function respond(courseResult: unknown, collegeResult: unknown) {
    const courseOrder = vi.fn().mockResolvedValue(courseResult);
    const collegeOrder = vi.fn().mockResolvedValue(collegeResult);
    const courseSelect = vi.fn().mockReturnValue({ order: courseOrder });
    const collegeSelect = vi.fn().mockReturnValue({ order: collegeOrder });
    from.mockImplementation((table: string) => ({ select: table === "courses" ? courseSelect : collegeSelect }));
    return { courseSelect, collegeSelect, courseOrder, collegeOrder };
  }

  it("loads actual IDs, course-to-college mappings, and colleges without courses", async () => {
    const queries = respond({ data: courses, error: null }, { data: colleges, error: null });
    expect(await loadReviewOptions()).toEqual({ courses, colleges });
    expect(queries.courseSelect).toHaveBeenCalledWith("id, college_id, course_name, course_code");
    expect(queries.collegeSelect).toHaveBeenCalledWith("id, college_name");
    expect(queries.courseOrder).toHaveBeenCalledWith("course_code");
    expect(queries.collegeOrder).toHaveBeenCalledWith("college_name");
  });

  it("returns empty lists when the database has no rows", async () => {
    respond({ data: [], error: null }, { data: [], error: null });
    expect(await loadReviewOptions()).toEqual({ courses: [], colleges: [] });
  });

  it.each(["courses", "colleges"])("reports a failed %s query instead of using hardcoded options", async (failedTable) => {
    respond(
      { data: courses, error: failedTable === "courses" ? { message: "failure" } : null },
      { data: colleges, error: failedTable === "colleges" ? { message: "failure" } : null },
    );
    await expect(loadReviewOptions()).rejects.toThrow("Unable to load courses and colleges");
  });

  it("reports missing Supabase configuration", async () => {
    createClient.mockReturnValue(null);
    await expect(loadReviewOptions()).rejects.toThrow("Supabase is not configured");
    expect(from).not.toHaveBeenCalled();
  });
});
