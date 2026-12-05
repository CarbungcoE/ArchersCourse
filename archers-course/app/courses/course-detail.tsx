import Link from "next/link";
import { DemoBadge } from "@/app/components/demo-badge";
import { ReviewVotes, VotableReviewCard } from "@/app/home/review-votes";
import type { Review } from "@/data/mock-reviews";
import styles from "@/app/courses/courses.module.css";
import type { Course } from "@/data/mock-courses";

export default function CourseDetail({ course, reviews }: { course: Course; reviews: readonly Review[] }) {
  return (
      <ReviewVotes reviews={reviews}>
      <section className={styles.courseDetail} aria-labelledby="course-heading">
        <Link href="/courses" className={styles.backToCourses}>Back to courses</Link>
        <header className={styles.courseDetailHeader}>
          <div className={styles.courseDetailTitle}>
            <h1 id="course-heading">{course.name ?? course.code}</h1>
            {course.isDemo && <DemoBadge />}
          </div>
          <p className={styles.courseDetailCode}>{course.code}</p>
          <p className={styles.courseDetailCollege}>{course.college}</p>
          {course.description && <p className={styles.courseDescription}>{course.description}</p>}
        </header>

        <div className={styles.courseReviewsHeading}>
          <h2>Reviews</h2>
          <span>{reviews.length} {reviews.length === 1 ? "review" : "reviews"}</span>
        </div>
        {reviews.length ? (
          <ol aria-label={`Reviews for ${course.code}`} className={styles.courseReviewList}>
            {reviews.map((review) => (
              <li key={review.id}>
                <VotableReviewCard review={review} />
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.emptyCourses} role="status">No reviews yet for this course.</p>
        )}
      </section>
      </ReviewVotes>
  );
}
