import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchCourseCatalog } from "../data/course-catalog";
import { loadCourseDetail, loadReviewDetail } from "../data/detail-pages.client";

const { createClient, from } = vi.hoisted(() => ({ createClient: vi.fn(), from: vi.fn() }));
vi.mock("@/utils/supabase/client", () => ({ createClient }));
const review = { id: 37, course_id: 11, author_name: "Miguel", student_id: "ID 124", course_name: "SQL", course_type: "Core", review_title: "Saved review", review_body: "Body", review_date: "2026-12-03", review_tags: [], review_difficulty: 5, review_upvotes: 0, is_demo: false };
const course = { id: 11, course_name: "SQL", course_code: "CCINFOM", college_name: "Computer Studies", course_desc: "Databases", course_rev_tot: 1, is_demo: false };

beforeEach(() => { vi.resetAllMocks(); createClient.mockReturnValue({ from }); });

function detailQuery(result: unknown) {
  const eq = vi.fn().mockReturnValue({ maybeSingle: vi.fn().mockResolvedValue(result) });
  return { select: vi.fn().mockReturnValue({ eq }), eq };
}

const originalCoursesQuery = {
  select: () => ({ eq: () => ({ order: () => ({ order: () => ({
    range: async () => ({ data: [], error: null }),
  }) }) }) }),
};

describe("browser detail data", () => {
  it("lists live course IDs and counts, including courses with no reviews", async () => {
    const rows = [ { ...course, id: 18, course_code: "CCICOMP", course_rev_tot: 0 },
      { ...course, id: 29, course_code: "CCDSALG", course_rev_tot: 3 } ];
    from.mockReturnValue({ select: () => ({ order: () => ({ order: async () => ({ data: rows, error: null }) }) }) });
    expect(await fetchCourseCatalog(createClient())).toMatchObject([
      { id: "18", reviewCount: 0 }, { id: "29", reviewCount: 3 },
    ]);
    expect(from).toHaveBeenCalledWith("course_catalog");
  });
  it.each(["ccicomp", "ccdsalg"])("resolves the old Pages link for %s", async slug => {
    const query = detailQuery({ data: null, error: null });
    from.mockReturnValue(query);
    await loadCourseDetail(slug);
    expect(query.eq).toHaveBeenCalledWith("course_code", slug.toUpperCase());
  });
  it("loads a database review that did not exist at build time", async () => {
    const query = detailQuery({ data: review, error: null });
    from.mockReturnValue(query);
    expect(await loadReviewDetail("37")).toMatchObject({ id: "37", author: "Miguel", studentId: "ID 124" });
    expect(query.eq).toHaveBeenCalledWith("id", 37);
  });
  it("rejects missing, malformed and unsafe review IDs without querying", async () => {
    for (const id of ["", "abc", "-1", "1.2", "9007199254740992"]) expect(await loadReviewDetail(id)).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });
  it("distinguishes a missing review from a failed query", async () => {
    from.mockReturnValue(detailQuery({ data: null, error: null }));
    expect(await loadReviewDetail("37")).toBeNull();
    from.mockReturnValue(detailQuery({ data: null, error: { message: "Offline" } }));
    await expect(loadReviewDetail("37")).rejects.toThrow("Unable to load");
  });
  it("resolves course codes and queries reviews using the database course ID", async () => {
    const query = detailQuery({ data: course, error: null });
    const eq = vi.fn().mockReturnValue({ order: () => ({ order: () => ({ range: async () => ({ data: [review], error: null }) }) }) });
    const links = { select: () => ({ or: async () => ({ data: [], error: null }) }) };
    from.mockImplementation((table) => table === "course_catalog" ? query
      : table === "review_catalog" ? { select: () => ({ eq }) }
        : table === "original_merged_courses" ? originalCoursesQuery : links);
    const result = await loadCourseDetail("CCINFOM");
    expect(query.eq).toHaveBeenCalledWith("course_code", "CCINFOM");
    expect(eq).toHaveBeenCalledWith("course_id", 11);
    expect(result?.reviews[0]?.id).toBe("37");
    expect(result?.course.id).toBe("11");
    expect(result?.prerequisites).toEqual([]);
    expect(result?.requiredFor).toEqual([]);
  });
  it("loads both prerequisite directions and their linked courses", async () => {
    const baseCourseQuery = detailQuery({ data: course, error: null });
    const reviewQuery = {
      select: () => ({ eq: () => ({ order: () => ({ order: () => ({ range: async () => ({ data: [review], error: null }) }) }) }) }),
    };
    const relationQuery = {
      select: () => ({
        or: async () => ({
          data: [{ course_id: 11, prereq_course_id: 18 }, { course_id: 29, prereq_course_id: 11 }],
          error: null,
        }),
      }),
    };
    const relatedCoursesQuery = {
      select: () => ({
        in: async () => ({
          data: [
            { ...course, id: 18, course_code: "CCICOMP", course_name: "Intro to Computing" },
            { ...course, id: 29, course_code: "CCDSALG", course_name: "Data Structures" },
          ],
          error: null,
        }),
      }),
    };
    from.mockReturnValueOnce(baseCourseQuery).mockReturnValueOnce(reviewQuery)
      .mockReturnValueOnce(relationQuery).mockReturnValueOnce(originalCoursesQuery).mockReturnValueOnce(relatedCoursesQuery);

    const result = await loadCourseDetail("CCINFOM");
    expect(result?.prerequisites.map(({ id, code }) => ({ id, code }))).toEqual([{ id: "18", code: "CCICOMP" }]);
    expect(result?.requiredFor.map(({ id, code }) => ({ id, code }))).toEqual([{ id: "29", code: "CCDSALG" }]);
  });
  it("also resolves numeric course IDs and handles missing courses", async () => {
    const query = detailQuery({ data: null, error: null });
    from.mockReturnValue(query);
    expect(await loadCourseDetail("11")).toBeNull();
    expect(query.eq).toHaveBeenCalledWith("id", 11);
  });
  it("reports course review query failures rather than showing an empty list", async () => {
    from.mockImplementation((table) => table === "course_catalog" ? detailQuery({ data: course, error: null })
      : table === "review_catalog"
        ? { select: () => ({ eq: () => ({ order: () => ({ order: () => ({ range: async () => ({ data: null, error: { message: "Offline" } }) }) }) }) }) }
        : table === "original_merged_courses" ? originalCoursesQuery
          : { select: () => ({ or: async () => ({ data: [], error: null }) }) });
    await expect(loadCourseDetail("11")).rejects.toThrow("Unable to load course reviews");
  });
});
