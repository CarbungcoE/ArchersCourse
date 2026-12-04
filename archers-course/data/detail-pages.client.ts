import { createClient } from "@/utils/supabase/client";
import { mapReviewCatalogRow } from "./review-catalog";
import { mapCourseCatalogRow } from "./course-catalog";

const reviewColumns = "id, author_name, student_id, course_id, course_name, course_type, review_title, review_body, review_date, review_tags, review_difficulty, review_upvotes, is_demo, author_avatar_url";
const courseColumns = "id, course_name, course_code, college_name, course_desc, course_rev_tot, is_demo";

export async function loadReviewDetail(id: string) {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
  const supabase = createClient();
  if (!supabase) throw new Error("Review details are unavailable.");
  const { data, error } = await supabase.from("review_catalog").select(reviewColumns).eq("id", Number(id)).maybeSingle();
  if (error) throw new Error("Unable to load this review. Please try again.");
  return data ? mapReviewCatalogRow(data) : null;
}

export async function loadCourseDetail(id: string) {
  if (!id.trim()) return null;
  const numeric = /^[1-9]\d*$/.test(id);
  if (numeric && !Number.isSafeInteger(Number(id))) return null;
  const supabase = createClient();
  if (!supabase) throw new Error("Course details are unavailable.");
  const query = supabase.from("course_catalog").select(courseColumns);
  const { data, error } = await (numeric ? query.eq("id", Number(id)) : query.eq("course_code", id)).maybeSingle();
  if (error) throw new Error("Unable to load this course. Please try again.");
  if (!data) return null;
  const course = mapCourseCatalogRow(data);
  const reviews = await supabase.from("review_catalog").select(reviewColumns).eq("course_id", Number(course.id))
    .order("review_date", { ascending: false }).order("id", { ascending: false });
  if (reviews.error || !reviews.data) throw new Error("Unable to load course reviews. Please try again.");
  return { course, reviews: reviews.data.map(mapReviewCatalogRow) };
}
