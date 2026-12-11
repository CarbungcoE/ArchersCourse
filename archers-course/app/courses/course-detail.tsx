import Link from "next/link";
import { DemoBadge } from "@/app/components/demo-badge";
import { ReviewVotes, VotableReviewCard } from "@/app/home/review-votes";
import type { Review } from "@/data/mock-reviews";
import styles from "@/app/courses/courses.module.css";
import type { Course } from "@/data/mock-courses";
import { courseHref } from "@/utils/detail-links";

type RelatedCourse = Pick<Course, "id" | "code" | "name">;

function CourseLinks({ title, courses, emptyText }: {
  title: string;
  courses: readonly RelatedCourse[];
  emptyText: string;
}) {
  return (
    <section className={styles.courseLinkGroup} aria-label={title}>
      <h2>{title}</h2>
      {courses.length ? (
        <ul>
          {courses.map((related) => (
            <li key={related.id}>
              <Link href={courseHref(related.id)} className={styles.courseRelationLink}>
                {related.code}{related.name && related.name !== related.code ? ` · ${related.name}` : ""}
              </Link>
            </li>
          ))}
        </ul>
      ) : <p>{emptyText}</p>}
    </section>
  );
}

export default function CourseDetail({ course, reviews, prerequisites, requiredFor }: {
  course: Course;
  reviews: readonly Review[];
  prerequisites: readonly RelatedCourse[];
  requiredFor: readonly RelatedCourse[];
}) {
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
          <div className={styles.courseRelationships}>
            <CourseLinks title="Prerequisites" courses={prerequisites} emptyText="No prerequisites linked." />
            <CourseLinks title="Pre-requisite to" courses={requiredFor} emptyText="This course is not linked as a prerequisite." />
          </div>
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
