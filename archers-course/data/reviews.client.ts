import { createClient } from "@/utils/supabase/client";
import { mapReviewCatalogRow } from "./review-catalog";

export async function loadReviewCatalog() {
  const supabase = createClient();
  if (!supabase) throw new Error("Reviews are unavailable. Please try again later.");
  const { data, error } = await supabase.from("review_catalog")
    .select("id, author_name, student_id, course_id, course_name, course_type, review_title, review_body, review_date, review_tags, review_difficulty, review_upvotes, is_demo, author_avatar_url")
    .order("review_date", { ascending: false }).order("id", { ascending: false });
  if (error || !data) throw new Error("Unable to load reviews. Please try again.");
  return data.map(mapReviewCatalogRow);
}
