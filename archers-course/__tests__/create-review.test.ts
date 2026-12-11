import { beforeEach, describe, expect, it, vi } from "vitest";
import { createReview, validateNewReview } from "../data/create-review.client";

const { createClient, from, getUser } = vi.hoisted(() => ({ createClient: vi.fn(), from: vi.fn(), getUser: vi.fn() }));
vi.mock("@/utils/supabase/client", () => ({ createClient }));
const input = { courseId: "11", collegeId: "1", title: " Helpful labs ", body: " Practice SQL early. ", difficulty: "7", workload: "8", tags: "#SQL, Hands-on, #SQL, ,Hands-on" };

beforeEach(() => {
  vi.resetAllMocks();
  createClient.mockReturnValue({ from, auth: { getUser } });
  getUser.mockResolvedValue({ data: { user: { id: "verified-user" } }, error: null });
});

function mockDatabase(result: { data: { id: number } | null; error: { code: string } | null }) {
  const insert = vi.fn().mockReturnValue({ select: () => ({ single: async () => result }) });
  const courseSingle = vi.fn().mockResolvedValue({ data: { id: 11 }, error: null });
  const eq = vi.fn();
  eq.mockReturnValue({ eq, single: courseSingle });
  from.mockImplementation((table) => table === "courses" ? { select: () => ({ eq }) } : { insert });
  return { insert, courseSingle, eq };
}

describe("real review submission", () => {
  it("normalizes text and optional comma-separated tags", () => {
    expect(validateNewReview(input)).toEqual({ courseId: 11, collegeId: 1, title: "Helpful labs", body: "Practice SQL early.", difficulty: 7, workload: 8, tags: ["#SQL", "#Hands-on"] });
    expect(validateNewReview({ ...input, tags: "" }).tags).toEqual([]);
  });
  it("accepts the full 2,048-character limit including unicode", () => {
    expect(validateNewReview({ ...input, body: "a".repeat(2048) }).body).toHaveLength(2048);
    expect([...validateNewReview({ ...input, body: "😀".repeat(2048) }).body]).toHaveLength(2048);
  });
  it("rejects invalid selections, blank or overlong text, and invalid difficulty or workload", () => {
    for (const patch of [{ courseId: "0" }, { collegeId: "no" }, { title: " " }, { title: "a".repeat(121) }, { body: " " }, { body: "a".repeat(2049) }, { difficulty: "0" }, { difficulty: "11" }, { difficulty: "1.5" }, { workload: "" }, { workload: "0" }, { workload: "11" }, { workload: "2.5" }]) {
      expect(() => validateNewReview({ ...input, ...patch })).toThrow();
    }
  });
  it("saves immediately using the verified account and matching college", async () => {
    const { insert, eq } = mockDatabase({ data: { id: 37 }, error: null });
    expect(await createReview(input)).toBe(37);
    expect(getUser).toHaveBeenCalledOnce();
    expect(eq).toHaveBeenCalledWith("id", 11);
    expect(eq).toHaveBeenCalledWith("college_id", 1);
    expect(insert).toHaveBeenCalledWith({ user_id: "verified-user", course_id: 11, review_title: "Helpful labs", review_body: "Practice SQL early.", review_difficulty: 7, review_workload: 8, review_tags: ["#SQL", "#Hands-on"] });
  });
  it("does not write when the user is signed out", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(createReview(input)).rejects.toThrow("sign in again");
    expect(from).not.toHaveBeenCalled();
  });
  it("does not write a course that fails the college lookup", async () => {
    const { insert, courseSingle } = mockDatabase({ data: { id: 37 }, error: null });
    courseSingle.mockResolvedValue({ data: null, error: null });
    await expect(createReview(input)).rejects.toThrow("doesn't belong");
    expect(insert).not.toHaveBeenCalled();
  });
  it("turns the database uniqueness failure into a clear duplicate message", async () => {
    mockDatabase({ data: null, error: { code: "23505" } });
    await expect(createReview(input)).rejects.toThrow("already reviewed this course");
  });
  it("reports database errors and missing result rows without claiming success", async () => {
    mockDatabase({ data: null, error: { code: "42501" } });
    await expect(createReview(input)).rejects.toThrow("Unable to save");
    mockDatabase({ data: null, error: null });
    await expect(createReview(input)).rejects.toThrow("Unable to save");
  });
  it("does not start a database operation for invalid input or missing config", async () => {
    await expect(createReview({ ...input, body: " " })).rejects.toThrow();
    expect(getUser).not.toHaveBeenCalled();
    createClient.mockReturnValue(null);
    await expect(createReview(input)).rejects.toThrow("unavailable");
  });
});
