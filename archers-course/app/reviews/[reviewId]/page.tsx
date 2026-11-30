import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getReviewByIdentifier } from "@/data/reviews.server";
import { DemoBadge } from "@/app/components/demo-badge";
import { mockReviews } from "@/data/mock-reviews";
import { isPagesBuild } from "@/utils/deployment";
import CoursePageAccount from "@/app/courses/course-page-account";
import { ReviewCard } from "@/app/home/review-card";
import styles from "@/app/courses/courses.module.css";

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
      <section className={styles.courseDetail} aria-labelledby="review-heading">
        <Link href={`/courses/${encodeURIComponent(review.courseId)}`} className={styles.backToCourses}>
          Back to {review.course}
        </Link>
        <header className={styles.courseDetailHeader}>
          <div className={styles.courseDetailTitle}>
            <h1 id="review-heading">{review.title}</h1>
            {review.isDemo && <DemoBadge />}
          </div>
          <p className={styles.courseDetailCode}>{review.course}</p>
        </header>
        <ol aria-label={`Review: ${review.title}`} className={styles.courseReviewList}>
          <li>
            <ReviewCard review={review} voted={false} linkToReview={false} />
          </li>
        </ol>
      </section>
    </CoursePageAccount>
  );
}
