import type { Metadata } from "next";
import { getHomeAccountSnapshot } from "@/data/home-account.server";
import { getReviewCatalog } from "@/data/reviews.server";
import { isPagesBuild } from "@/utils/deployment";
import HomeAccount from "./home-account";

export const metadata: Metadata = { title: "Home | ArchersCourse" };
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const allowAnonymousPreview = isPagesBuild && process.env.NODE_ENV === "development";
  const [reviews, account] = await Promise.all([getReviewCatalog(), getHomeAccountSnapshot()]);
  return (
    <HomeAccount reviews={reviews} allowAnonymousPreview={allowAnonymousPreview}
      initialRole={account.role} initialAccount={account.account} initialUserId={account.userId} />
  );
}
