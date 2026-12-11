import type { Database } from "@/utils/supabase/database.types";

type RequestRow = Pick<
  Database["public"]["Tables"]["course_requests"]["Row"],
  "id" | "course_code" | "course_name" | "college_id" | "course_info" | "request_proof" | "request_date"
> & {
  colleges: { college_name: string } | null;
  user_profiles: { full_name: string | null } | null;
};

export type PrerequisiteOption = Pick<
  Database["public"]["Tables"]["courses"]["Row"],
  "id" | "course_code" | "course_name"
>;

export type CourseRequest = {
  id: number;
  code: string;
  name: string;
  collegeId: number;
  info: string;
  proofUrl: string | null;
  college: string;
  requestedBy: string;
  requestedOn: string;
};

export const pendingRequestColumns =
  "id, course_code, course_name, college_id, course_info, request_proof, request_date, colleges(college_name), user_profiles(full_name)";

/** Only web links are clickable; the database enforces this too. */
export function webLinkOrNull(url: string): string | null {
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
}

export function mapCourseRequestRow(row: RequestRow): CourseRequest {
  return {
    id: row.id,
    code: row.course_code,
    name: row.course_name,
    collegeId: row.college_id,
    info: row.course_info,
    proofUrl: webLinkOrNull(row.request_proof),
    college: row.colleges?.college_name ?? "Unknown college",
    requestedBy: row.user_profiles?.full_name?.trim() || "Unknown student",
    requestedOn: row.request_date,
  };
}
