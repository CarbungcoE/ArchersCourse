import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/utils/supabase/database.types";
import { mapReviewCatalogRow, reviewColumns } from "./review-catalog";
import type { Review } from "./mock-reviews";

export async function fetchReviewsForCourse(client: SupabaseClient<Database>, courseId: number): Promise<Review[]> {
  const reviews: Review[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from("review_catalog").select(reviewColumns).eq("course_id", courseId)
      .order("review_date", { ascending: false }).order("id", { ascending: false }).range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Unable to load course reviews for ${courseId}: ${error.message}`);
    reviews.push(...data.map(mapReviewCatalogRow));
    if (data.length < pageSize) return reviews;
  }
}
