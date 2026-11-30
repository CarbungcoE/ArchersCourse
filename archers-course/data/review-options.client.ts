import { createClient } from "@/utils/supabase/client";
import type { ReviewCollegeOption, ReviewCourseOption } from "./review-options";

export async function loadReviewOptions(): Promise<{ courses: ReviewCourseOption[]; colleges: ReviewCollegeOption[] }> {
  const supabase = createClient();
  if (!supabase) throw new Error("Supabase is not configured. Course and college options are unavailable.");

  const [courses, colleges] = await Promise.all([
    supabase.from("courses").select("id, college_id, course_name, course_code").order("course_code"),
    supabase.from("colleges").select("id, college_name").order("college_name"),
  ]);

  if (courses.error || colleges.error) {
    throw new Error("Unable to load courses and colleges. Please try again.");
  }

  return { courses: courses.data ?? [], colleges: colleges.data ?? [] };
}
