import { createClient } from "@/utils/supabase/client";
import { validateReviewFields, type ReviewFields } from "./create-review.client";
import { loadReviewDetail } from "./detail-pages.client";

export async function loadReviewForEdit(id: string, userId: string) {
  const review = await loadReviewDetail(id);
  if (!review || review.isDemo || review.authorId !== userId) {
    throw new Error("Only the author can edit an existing review.");
  }
  const client = createClient();
  if (!client) throw new Error("Unable to load course information.");
  const { data, error } = await client.from("course_catalog").select("course_code, college_name")
    .eq("id", Number(review.courseId)).single();
  if (error || !data) throw new Error("Unable to load course information.");
  return { review, courseCode: data.course_code, college: data.college_name };
}

export async function saveReviewEdits(id: string, userId: string, fields: ReviewFields) {
  const values = validateReviewFields(fields);
  const client = createClient();
  if (!client) throw new Error("Sign in to edit your review.");
  const { data, error } = await client.from("reviews").update({
    review_title: values.title, review_body: values.body,
    review_tags: values.tags, review_difficulty: values.difficulty, review_workload: values.workload,
  }).eq("id", Number(id)).eq("user_id", userId).eq("is_demo", false).select("id").maybeSingle();
  if (error || !data) throw new Error("Unable to save. Check your session and that the review still exists.");
}
