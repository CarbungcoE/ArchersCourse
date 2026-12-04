import Link from "next/link";
import { ReviewVotes, VotableReviewCard } from "@/app/home/review-votes";
import type { Review } from "@/data/mock-reviews";
import styles from "@/app/courses/courses.module.css";
import { courseHref } from "@/utils/detail-links";

export default function ReviewDetail({ review }: { review: Review }) {
  return (
    <ReviewVotes reviews={[review]}>
      <section className={styles.reviewDetailPage} aria-label="Full course review">
        <Link href={courseHref(review.courseId)} className={styles.backToCourses}>
          Back to {review.course}
        </Link>
        <h1 className="sr-only">{review.title}</h1>
        <div className={styles.reviewDetailCard}>
          <VotableReviewCard review={review} linkToReview={false} fullBody />
        </div>
      </section>
    </ReviewVotes>
  );
}
