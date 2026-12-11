import { createClient } from "@/utils/supabase/client";

export type NewReviewInput = { courseId: string; collegeId: string; title: string; body: string; difficulty: string; workload: string; tags: string };

export type ReviewFields = Omit<NewReviewInput, "courseId" | "collegeId">;

export function validateReviewFields(input: ReviewFields) {
  const difficulty = Number(input.difficulty);
  const workload = Number(input.workload);
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title || [...title].length > 120) throw new Error("Enter a review title of 1–120 characters.");
  if (!body || [...body].length > 2048) throw new Error("Enter a review of 1–2,048 characters.");
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 10) throw new Error("Choose a difficulty rating from 1 to 10.");
  if (!Number.isInteger(workload) || workload < 1 || workload > 10) throw new Error("Choose a workload rating from 1 to 10.");
  const tags = [...new Set(input.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
    .map((tag) => tag.startsWith("#") ? tag : `#${tag}`))];
  return { title, body, difficulty, workload, tags };
}

export function validateNewReview(input: NewReviewInput) {
  const courseId = Number(input.courseId);
  const collegeId = Number(input.collegeId);
  if (!Number.isSafeInteger(courseId) || courseId < 1 || !Number.isSafeInteger(collegeId) || collegeId < 1) {
    throw new Error("Please select a course and its college.");
  }
  return { courseId, collegeId, ...validateReviewFields(input) };
}

export async function createReview(input: NewReviewInput) {
  const review = validateNewReview(input);
  const supabase = createClient();
  if (!supabase) throw new Error("Review submission is unavailable. Please try again later.");
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("Your session has expired. Please sign in again before submitting.");

  const { data: course, error: courseError } = await supabase.from("courses").select("id")
    .eq("id", review.courseId).eq("college_id", review.collegeId).single();
  if (courseError || !course) throw new Error("The selected course is unavailable or doesn't belong to this college. Please select it again.");

  const { data, error } = await supabase.from("reviews").insert({
    user_id: auth.user.id,
    course_id: review.courseId,
    review_title: review.title,
    review_body: review.body,
    review_difficulty: review.difficulty,
    review_workload: review.workload,
    review_tags: review.tags,
  }).select("id").single();
  if (error?.code === "23505") throw new Error("You have already reviewed this course. You can only submit one review per course.");
  if (error || !data) throw new Error("Unable to save your review. Your text has been kept so you can try again.");
  return data.id;
}
