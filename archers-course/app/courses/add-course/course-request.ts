/** Reads the add-course form into course_requests columns: trimmed, with the code upper-cased. */
export function readCourseRequest(form: FormData) {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  return {
    course_code: text("code").toUpperCase(),
    course_name: text("name"),
    college_id: Number(text("college")),
    course_info: text("information"),
    request_proof: text("proof"),
  };
}

export type RequestStatus = "Pending" | "Approved" | "Denied";

export type MyCourseRequest = {
  id: number;
  code: string;
  name: string;
  collegeId: number;
  college: string;
  information: string;
  proof: string;
  requestedOn: string;
  status: RequestStatus;
};

export const myRequestColumns =
  "id, course_code, course_name, college_id, course_info, request_proof, request_date, approval_status, colleges(college_name)";

export function mapMyCourseRequestRow(row: {
  id: number;
  course_code: string;
  course_name: string;
  college_id: number;
  course_info: string;
  request_proof: string;
  request_date: string;
  approval_status: RequestStatus;
  colleges: { college_name: string } | null;
}): MyCourseRequest {
  return {
    id: row.id,
    code: row.course_code,
    name: row.course_name,
    collegeId: row.college_id,
    college: row.colleges?.college_name ?? "Unknown college",
    information: row.course_info,
    proof: row.request_proof,
    requestedOn: row.request_date,
    status: row.approval_status,
  };
}

export const statusDescriptions: Record<RequestStatus, string> = {
  Pending: "Waiting for an admin to review",
  Approved: "Added to the course catalog",
  Denied: "Not added to the catalog",
};
