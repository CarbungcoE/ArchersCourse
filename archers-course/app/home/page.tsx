import type { Metadata } from "next";
import { getReviewCatalog } from "@/data/reviews.server";
import { isPagesBuild } from "@/utils/deployment";
import HomeAccount from "./home-account";

export const metadata: Metadata = { title: "Home | ArchersCourse" };
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const allowAnonymousPreview = isPagesBuild && process.env.NODE_ENV === "development";
  const reviews = await getReviewCatalog();
  return <HomeAccount reviews={reviews} allowAnonymousPreview={allowAnonymousPreview} />;
}
