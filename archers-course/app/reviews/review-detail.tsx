import Link from "next/link";
import { DemoBadge } from "@/app/components/demo-badge";
import { ReviewCard } from "@/app/home/review-card";
import type { Review } from "@/data/mock-reviews";
import styles from "@/app/courses/courses.module.css";
import { courseHref } from "@/utils/detail-links";

export default function ReviewDetail({ review }: { review: Review }) {
  return (
      <section className={styles.courseDetail} aria-labelledby="review-heading">
        <Link href={courseHref(review.courseId)} className={styles.backToCourses}>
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
  );
}
