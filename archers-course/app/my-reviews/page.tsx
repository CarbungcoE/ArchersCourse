import type { Metadata } from "next";
import HomeAccount from "@/app/home/home-account";
import { getHomeAccountSnapshot } from "@/data/home-account.server";

export const metadata: Metadata = { title: "My Reviews | ArchersCourse" };

export default async function MyReviewsPage() {
  const account = await getHomeAccountSnapshot();
  return <HomeAccount activePage="my-reviews" reviews={[]} allowAnonymousPreview={false}
    initialRole={account.role} initialAccount={account.account} initialUserId={account.userId} />;
}
