import type { ReactNode } from "react";
import { getHomeAccountSnapshot } from "@/data/home-account.server";
import { mockReviews } from "@/data/mock-reviews";
import { isPagesBuild } from "@/utils/deployment";
import HomeAccount from "../home/home-account";
import type { HomePage } from "../home/home-role";

type CoursePage = Exclude<HomePage, "home">;

export default async function CoursePageAccount({ activePage, children }: {
  activePage: CoursePage;
  children: ReactNode;
}) {
  const allowAnonymousPreview = isPagesBuild && process.env.NODE_ENV === "development";
  const account = await getHomeAccountSnapshot();

  return (
    <HomeAccount reviews={mockReviews} allowAnonymousPreview={allowAnonymousPreview} activePage={activePage}
      initialRole={account.role} initialAccount={account.account} initialUserId={account.userId}>
      {children}
    </HomeAccount>
  );
}
