import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  allowedCollegeCodes, allowedProfileColleges, loadProfileDetails, needsProfileDetails,
  profileSubtitle, saveProfileDetails, validateProfileDetails,
} from "../data/profile-details.client";

const { createClient, from } = vi.hoisted(() => ({ createClient: vi.fn(), from: vi.fn() }));
vi.mock("@/utils/supabase/client", () => ({ createClient }));
const colleges = [{ id: 1, college_name: "Computer Studies" }];
const complete = { college_id: 1, degree: "BS Computer Science", year_level: 123 };
const input = { collegeId: "1", degree: " BS Computer Science ", yearLevel: "123" };

beforeEach(() => { vi.resetAllMocks(); createClient.mockReturnValue({ from }); });

describe("profile completion", () => {
  it("formats the sidebar batch and program, omitting missing values", () => {
    expect(profileSubtitle({ ...complete, year_level: 124 })).toBe("ID 124 · BS Computer Science");
    expect(profileSubtitle({ ...complete, year_level: null })).toBe("BS Computer Science");
    expect(profileSubtitle({ ...complete, degree: null })).toBe("ID 123");
    expect(profileSubtitle({ ...complete, year_level: null, degree: " " })).toBe("");
  });
  it("prompts for each missing field, blanks and unsupported years", () => {
    expect(needsProfileDetails(complete)).toBe(false);
    for (const profile of [{ ...complete, college_id: null }, { ...complete, degree: "  " }, { ...complete, year_level: null }, { ...complete, year_level: 0 }]) {
      expect(needsProfileDetails(profile)).toBe(true);
    }
  });
  it("trims the degree and stores college and year IDs as numbers", () => {
    expect(validateProfileDetails(input, colleges)).toEqual(complete);
    expect(validateProfileDetails({ ...input, degree: "BS Computer Science Major in Software Technology" }, colleges).degree).toBe("BS Computer Science Major in Software Technology");
  });
  it("rejects unknown colleges, empty/overlong degrees and invalid years", () => {
    for (const invalid of [
      { ...input, collegeId: "999" },
      { ...input, degree: " " },
      { ...input, degree: "a".repeat(51) },
      { ...input, yearLevel: "0" },
      { ...input, yearLevel: "12" },
      { ...input, yearLevel: "1234" },
      { ...input, yearLevel: "1xx" },
      { ...input, yearLevel: "1.5" },
      { ...input, yearLevel: "" },
      { ...input, yearLevel: "1e2" },
      { ...input, yearLevel: "2147483648" },
    ]) {
      expect(() => validateProfileDetails(invalid, colleges)).toThrow();
    }
  });
  it("accepts three-digit batch IDs and recognizes saved values as complete", () => {
    for (const yearLevel of ["123", "124"]) {
      const profile = validateProfileDetails({ ...input, yearLevel }, colleges);
      expect(profile.year_level).toBe(Number(yearLevel));
      expect(needsProfileDetails(profile)).toBe(false);
    }
  });
  it("skips college loading for a complete profile", async () => {
    const eq = vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: complete, error: null }) });
    from.mockReturnValue({ select: vi.fn().mockReturnValue({ eq }) });
    expect(await loadProfileDetails("account-a")).toEqual({ profile: complete, colleges: [] });
    expect(eq).toHaveBeenCalledWith("id", "account-a");
    expect(from).toHaveBeenCalledTimes(1);
  });
  it("loads database college options for an incomplete profile", async () => {
    const profile = { ...complete, college_id: null };
    from.mockImplementation((table) => table === "user_profiles"
      ? { select: () => ({ eq: () => ({ single: async () => ({ data: profile, error: null }) }) }) }
      : { select: () => ({ order: async () => ({ data: colleges, error: null }) }) });
    expect(await loadProfileDetails("account-a")).toEqual({
      profile,
      colleges: [{ id: 1, college_name: "CCS" }],
    });
  });
  it("only exposes supported college codes, in the requested order", () => {
    const options = allowedProfileColleges([
      { id: 8, college_name: "School of Economics" },
      { id: 1, college_name: "College of Computer Studies" },
      { id: 3, college_name: "Other college" },
      { id: 7, college_name: "Ramon V. del Rosario College of Business" },
      { id: 6, college_name: "College of Science" },
      { id: 5, college_name: "College of Liberal Arts" },
      { id: 4, college_name: "Tanada-Diokno School of Law" },
      { id: 2, college_name: "Gokongwei College of Engineering" },
      { id: 9, college_name: "Br. Andrew Gonzalez FSC College of Education" },
    ]);
    expect(options).toEqual([
      { id: 9, college_name: "BAGCED" },
      { id: 1, college_name: "CCS" },
      { id: 4, college_name: "TDSOL" },
      { id: 5, college_name: "CLA" },
      { id: 6, college_name: "COS" },
      { id: 2, college_name: "GCOE" },
      { id: 7, college_name: "COB" },
      { id: 8, college_name: "SOE" },
    ]);
    expect(allowedCollegeCodes).toEqual(["BAGCED", "CCS", "TDSOL", "CLA", "COS", "GCOE", "COB", "SOE"]);
  });
  it("reports missing profile rows instead of treating them as complete", async () => {
    from.mockReturnValue({ select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }) });
    await expect(loadProfileDetails("account-a")).rejects.toThrow("Unable to load");
  });
  it("updates only the selected account's study fields and requires a returned row", async () => {
    const single = vi.fn().mockResolvedValue({ data: complete, error: null });
    const eq = vi.fn().mockReturnValue({ select: () => ({ single }) });
    const update = vi.fn().mockReturnValue({ eq });
    from.mockReturnValue({ update });
    expect(await saveProfileDetails("account-a", input, colleges)).toEqual(complete);
    expect(update).toHaveBeenCalledWith(complete);
    expect(eq).toHaveBeenCalledWith("id", "account-a");
    single.mockResolvedValue({ data: null, error: null });
    await expect(saveProfileDetails("account-a", input, colleges)).rejects.toThrow("Unable to save");
  });
  it("does not write invalid form values", async () => {
    await expect(saveProfileDetails("account-a", { ...input, degree: "" }, colleges)).rejects.toThrow();
    expect(from).not.toHaveBeenCalled();
  });
});
