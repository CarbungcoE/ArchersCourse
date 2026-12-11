import { secureAvatarUrl } from "@/utils/avatar";
import type { Database } from "@/utils/supabase/database.types";
import type { Review } from "./mock-reviews";

export const reviewColumns = "id, author_name, student_id, course_id, course_name, course_type, review_title, review_body, review_date, review_tags, review_difficulty, review_workload, review_upvotes, is_demo, author_avatar_url, author_id";

type ReviewCatalogRow = Database["public"]["Views"]["review_catalog"]["Row"];

export function mapReviewCatalogRow(row: ReviewCatalogRow): Review {
  if (
    row.id === null ||
    row.course_id === null ||
    row.author_name === null ||
    row.student_id === null ||
    row.course_name === null ||
    row.course_type === null ||
    row.review_title === null ||
    row.review_body === null ||
    row.review_date === null ||
    row.review_tags === null ||
    row.review_difficulty === null ||
    row.review_upvotes === null ||
    row.is_demo === null
  ) {
    throw new Error("The review catalog returned an incomplete review row.");
  }

  return {
    id: String(row.id),
    courseId: String(row.course_id),
    author: row.author_name,
    authorId: row.author_id,
    avatarUrl: secureAvatarUrl(row.author_avatar_url),
    studentId: row.student_id,
    date: row.review_date,
    course: row.course_name,
    title: row.review_title,
    courseType: row.course_type,
    difficulty: row.review_difficulty,
    workload: row.review_workload,
    body: row.review_body,
    upvotes: row.review_upvotes,
    tags: row.review_tags,
    isDemo: row.is_demo,
  };
}
