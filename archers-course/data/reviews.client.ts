import { createClient } from "@/utils/supabase/client";
import { mapReviewCatalogRow, reviewColumns } from "./review-catalog";

export async function loadReviewCatalog() {
  const supabase = createClient();
  if (!supabase) throw new Error("Reviews are unavailable. Please try again later.");
  const { data, error } = await supabase.from("review_catalog")
    .select(reviewColumns)
    .order("review_date", { ascending: false }).order("id", { ascending: false });
  if (error || !data) throw new Error("Unable to load reviews. Please try again.");
  return data.map(mapReviewCatalogRow);
}

export async function loadMyReviews(authorId: string) {
  const supabase = createClient();
  if (!supabase || !authorId) throw new Error("Sign in to view your reviews.");
  const reviews = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from("review_catalog").select(reviewColumns)
      .eq("author_id", authorId).order("review_date", { ascending: false })
      .order("id", { ascending: false }).range(offset, offset + pageSize - 1);
    if (error || !data) throw new Error("Unable to load your reviews.");
    reviews.push(...data.map(mapReviewCatalogRow));
    if (data.length < pageSize) return reviews;
  }
}

export async function deleteReview(id: string) {
  const supabase = createClient();
  if (!supabase) throw new Error("Sign in to delete this review.");
  const { data, error } = await supabase.from("reviews").delete()
    .eq("id", Number(id))
    .select("id").maybeSingle();
  if (error || !data) throw new Error("Unable to delete this review. Refresh and try again.");
}
