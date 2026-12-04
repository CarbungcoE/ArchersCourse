import { mockReviews, type Review } from "@/data/mock-reviews";
import { createClient } from "@/utils/supabase/server";
import { isPagesBuild } from "@/utils/deployment";
import { mapReviewCatalogRow } from "./review-catalog";

export async function getReviewCatalog(): Promise<readonly Review[]> {
  if (isPagesBuild || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return mockReviews;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("review_catalog")
    .select("id, author_name, student_id, course_id, course_name, course_type, review_title, review_body, review_date, review_tags, review_difficulty, review_upvotes, is_demo, author_avatar_url")
    .order("review_date", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    throw new Error(`Failed to load the review catalog: ${error.message}`);
  }

  return data.map(mapReviewCatalogRow);
}

export async function getReviewsForCourse(courseId: string): Promise<readonly Review[]> {
  if (isPagesBuild || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return mockReviews.filter((review) => review.courseId === courseId);
  }

  const numericCourseId = Number(courseId);
  if (!Number.isSafeInteger(numericCourseId) || numericCourseId < 1) {
    throw new Error(`Cannot load reviews for invalid course id ${courseId}.`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("review_catalog")
    .select("id, author_name, student_id, course_id, course_name, course_type, review_title, review_body, review_date, review_tags, review_difficulty, review_upvotes, is_demo, author_avatar_url")
    .eq("course_id", numericCourseId)
    .order("review_date", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    throw new Error(`Failed to load reviews for course ${courseId}: ${error.message}`);
  }

  return data.map(mapReviewCatalogRow);
}

export async function getReviewByIdentifier(identifier: string): Promise<Review | null> {
  if (isPagesBuild || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return mockReviews.find((review) => review.id === identifier) ?? null;
  }

  if (!/^[1-9]\d*$/.test(identifier)) return null;
  const reviewId = Number(identifier);
  if (!Number.isSafeInteger(reviewId)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("review_catalog")
    .select("id, author_name, student_id, course_id, course_name, course_type, review_title, review_body, review_date, review_tags, review_difficulty, review_upvotes, is_demo, author_avatar_url")
    .eq("id", reviewId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load review ${identifier}: ${error.message}`);
  }

  return data ? mapReviewCatalogRow(data) : null;
}
