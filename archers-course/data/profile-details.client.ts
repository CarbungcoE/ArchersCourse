import { createClient } from "@/utils/supabase/client";

export type ProfileDetails = { college_id: number | null; degree: string | null; year_level: number | null };
export type College = { id: number; college_name: string };
export type ProfileInput = { collegeId: string; degree: string; yearLevel: string };

function isValidYearLevel(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value > 0 && value <= 2147483647;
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
  if (!colleges.some((college) => college.id === collegeId)) throw new Error("Please select your college.");
  if (!degree || degree.length > 50) throw new Error("Enter your degree using 50 characters or fewer.");
  if (!/^[0-9]+$/.test(input.yearLevel.trim()) || !isValidYearLevel(yearLevel)) throw new Error("Enter a valid year level using digits, for example 123 or 124.");
  return { college_id: collegeId, degree, year_level: yearLevel };
}

export async function loadProfileDetails(userId: string) {
  const supabase = createClient();
  if (!supabase) throw new Error("Profile details are unavailable. Please try again.");
  const { data, error } = await supabase.from("user_profiles")
    .select("college_id, degree, year_level").eq("id", userId).single();
  if (error || !data) throw new Error("Unable to load your profile. Please try again.");
  if (!needsProfileDetails(data)) return { profile: data, colleges: [] as College[] };
  const colleges = await supabase.from("colleges").select("id, college_name").order("college_name");
  if (colleges.error || !colleges.data?.length) throw new Error("Unable to load college choices. Please try again.");
  return { profile: data, colleges: colleges.data };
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
