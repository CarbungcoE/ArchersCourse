import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getReviewByIdentifier } from "@/data/reviews.server";
import { mockReviews } from "@/data/mock-reviews";
import { isPagesBuild } from "@/utils/deployment";
import CoursePageAccount from "@/app/courses/course-page-account";

import ReviewDetail from "../review-detail";

export const metadata: Metadata = { title: "Course review | ArchersCourse" };

export function generateStaticParams() {
  return isPagesBuild ? mockReviews.map(({ id }) => ({ reviewId: id })) : [];
}

export default async function ReviewDetailPage({ params }: PageProps<"/reviews/[reviewId]">) {
  const { reviewId } = await params;
  const review = await getReviewByIdentifier(reviewId);
  if (!review) notFound();

  return (
    <CoursePageAccount activePage="courses">
      <ReviewDetail review={review} />
    </CoursePageAccount>
  );
}
