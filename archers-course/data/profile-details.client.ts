import { createClient } from "@/utils/supabase/client";

export type ProfileDetails = { college_id: number | null; degree: string | null; year_level: number | null };
export type College = { id: number; college_name: string };
export type ProfileInput = { collegeId: string; degree: string; yearLevel: string };

function isValidYearLevel(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value >= 100 && value <= 999;
}

export const allowedCollegeCodes = ["BAGCED", "CCS", "TDSOL", "CLA", "COS", "GCOE", "COB", "SOE"] as const;

const collegeAliases: Readonly<Record<string, (typeof allowedCollegeCodes)[number]>> = {
  BAGCED: "BAGCED",
  "BR. ANDREW GONZALEZ FSC COLLEGE OF EDUCATION": "BAGCED",
  CCS: "CCS",
  "COLLEGE OF COMPUTER STUDIES": "CCS",
  "COMPUTER STUDIES": "CCS",
  TDSOL: "TDSOL",
  "TAÑADA-DIOKNO SCHOOL OF LAW": "TDSOL",
  "TANADA-DIOKNO SCHOOL OF LAW": "TDSOL",
  CLA: "CLA",
  "COLLEGE OF LIBERAL ARTS": "CLA",
  COS: "COS",
  "COLLEGE OF SCIENCE": "COS",
  GCOE: "GCOE",
  "GOKONGWEI COLLEGE OF ENGINEERING": "GCOE",
  COB: "COB",
  "RAMON V. DEL ROSARIO COLLEGE OF BUSINESS": "COB",
  "COLLEGE OF BUSINESS": "COB",
  SOE: "SOE",
  "SCHOOL OF ECONOMICS": "SOE",
};

export function allowedProfileColleges(colleges: readonly College[]): College[] {
  const mapped = colleges.flatMap((college) => {
    const code = collegeAliases[college.college_name.trim().toLocaleUpperCase()];
    return code ? [{ ...college, college_name: code }] : [];
  });
  return allowedCollegeCodes.flatMap((code) => {
    const match = mapped.find((college) => college.college_name === code);
    return match ? [match] : [];
  });
}

export function profileSubtitle(profile: ProfileDetails) {
  const batch = isValidYearLevel(profile.year_level) ? `ID ${profile.year_level}` : "";
  return [batch, profile.degree?.trim()].filter(Boolean).join(" · ");
}

export function needsProfileDetails(profile: ProfileDetails) {
  return !profile.college_id || !profile.degree?.trim() || !isValidYearLevel(profile.year_level);
}

export function validateProfileDetails(input: ProfileInput, colleges: readonly College[]): ProfileDetails {
  const collegeId = Number(input.collegeId);
  const degree = input.degree.trim();
  const yearLevel = Number(input.yearLevel);
  if (!/^[1-9]\d*$/.test(input.collegeId) || !Number.isSafeInteger(collegeId)
    || !colleges.some((college) => college.id === collegeId)) {
    throw new Error("Please select your college.");
  }
  if (!degree || degree.length > 50) throw new Error("Enter your degree using 50 characters or fewer.");
  if (!/^[0-9]{3}$/.test(input.yearLevel.trim()) || !isValidYearLevel(yearLevel)) {
    throw new Error("Enter a three-digit batch ID number, for example 123 or 124.");
  }
  return { college_id: collegeId, degree, year_level: yearLevel };
}

export async function loadProfileDetails(userId: string, includeCollegeOptions = false) {
  const supabase = createClient();
  if (!supabase) throw new Error("Profile details are unavailable. Please try again.");
  const { data, error } = await supabase.from("user_profiles")
    .select("college_id, degree, year_level").eq("id", userId).single();
  if (error || !data) throw new Error("Unable to load your profile. Please try again.");
  if (!includeCollegeOptions && !needsProfileDetails(data)) return { profile: data, colleges: [] as College[] };
  const collegeResult = await supabase.from("colleges").select("id, college_name").order("college_name");
  if (collegeResult.error || !collegeResult.data?.length) throw new Error("Unable to load college choices. Please try again.");
  const colleges = allowedProfileColleges(collegeResult.data);
  if (!colleges.length) throw new Error("No supported college choices are available. Please contact an administrator.");
  return { profile: data, colleges };
}

export async function saveProfileDetails(userId: string, input: ProfileInput, colleges: readonly College[]) {
  const details = validateProfileDetails(input, colleges);
  const supabase = createClient();
  if (!supabase) throw new Error("Profile details are unavailable. Please try again.");
  const { data, error } = await supabase.from("user_profiles").update(details).eq("id", userId)
    .select("college_id, degree, year_level").single();
  if (error || !data || needsProfileDetails(data)) throw new Error("Unable to save your profile. Please try again.");
  return data;
}
