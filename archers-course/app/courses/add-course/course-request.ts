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
