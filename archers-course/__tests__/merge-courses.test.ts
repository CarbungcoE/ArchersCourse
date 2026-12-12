import { afterEach, describe, expect, it, vi } from "vitest";
import { mergeCourses } from "../app/admin/merge-courses.client";

const { createClient, rpc, from } = vi.hoisted(() => ({
  createClient: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
}));

vi.mock("@/utils/supabase/client", () => ({ createClient }));

afterEach(() => vi.clearAllMocks());

describe("course merge input validation", () => {
  it.each([
    { label: "no course IDs", sourceIds: [] },
    { label: "one course ID", sourceIds: [11] },
    { label: "the same course ID twice", sourceIds: [11, 11] },
    { label: "a duplicate among multiple IDs", sourceIds: [11, 12, 11] },
  ])("rejects $label before accessing Supabase", async ({ sourceIds }) => {
    createClient.mockReturnValue({ rpc, from });

    await expect(mergeCourses({
      sourceIds,
      title: "Merged Course",
      code: "MERGED",
      description: "A combined course",
    })).rejects.toThrow("Select at least two different courses.");

    expect(createClient).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });
});
