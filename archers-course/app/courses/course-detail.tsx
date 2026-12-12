import Link from "next/link";
import { DemoBadge } from "@/app/components/demo-badge";
import { ReviewVotes, VotableReviewCard } from "@/app/home/review-votes";
import type { Review } from "@/data/mock-reviews";
import styles from "@/app/courses/courses.module.css";
import type { OriginalCourse } from "@/data/course-links";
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

export function averageRating(values: readonly (number | null | undefined)[]) {
  const rated = values.filter((value): value is number => typeof value === "number");
  if (!rated.length) return null;
  return Math.round(rated.reduce((sum, value) => sum + value, 0) / rated.length * 10) / 10;
}

function RatingStat({ label, value }: { label: string; value: number | null }) {
  return (
    <div className={styles.courseStat}>
      <dt>{label}</dt>
      <dd>{value === null ? <span className={styles.courseStatEmpty}>Not rated yet</span> : `${value}/10`}</dd>
    </div>
  );
}

export default function CourseDetail({ course, reviews, prerequisites, requiredFor, originalCourses }: {
  course: Course;
  reviews: readonly Review[];
  prerequisites: readonly RelatedCourse[];
  requiredFor: readonly RelatedCourse[];
  originalCourses: readonly OriginalCourse[];
}) {
  return (
      <ReviewVotes reviews={reviews}>
      <section className={styles.courseDetail} aria-labelledby="course-heading">
        <Link href="/courses" className={styles.backToCourses}>Back to courses</Link>
        <article className={styles.courseDetailCard}>
          <header className={styles.courseDetailHeader}>
            <div>
              <div className={styles.courseDetailTitle}>
                <h1 id="course-heading">{course.name ?? course.code}</h1>
                {course.isDemo && <DemoBadge />}
              </div>
              <p className={styles.courseDetailCode}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 17c0-1.1.9-2 2-2h13" /></svg>
                {course.code} | {course.college}</p>
            </div>
            <span className={styles.courseReviewCount}><strong>{reviews.length}</strong> {reviews.length === 1 ? "review" : "reviews"}</span>
          </header>
          <div className={styles.courseDetailGrid}>
            <section className={styles.courseDescriptionCell} aria-labelledby="course-description-heading">
              <h2 id="course-description-heading" className={styles.courseCellLabel}>Course Description</h2>
              <p className={styles.courseDescription}>{course.description || "No description has been added for this course yet."}</p>
            </section>
            <dl className={styles.courseStats}>
              <RatingStat label="Difficulty Level" value={averageRating(reviews.map((review) => review.difficulty))} />
              <RatingStat label="Workload Level" value={averageRating(reviews.map((review) => review.workload))} />
            </dl>
            <div className={styles.courseRelationships}>
              <CourseLinks title="Pre-requisite to" courses={requiredFor} emptyText="This course is not linked as a prerequisite." />
              <CourseLinks title="Prerequisites" courses={prerequisites} emptyText="No prerequisites linked." />
              {originalCourses.length > 0 && (
                <section className={styles.courseLinkGroup} aria-labelledby="original-courses-heading">
                  <h2 id="original-courses-heading">Original Courses</h2>
                  <ul className={styles.originalCourses}>
                    {originalCourses.map(({ id, code, name }) => (
                      <li key={id}>{code}{name !== code && <> &middot; {name}</>}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </article>

        <h2 className={styles.courseReviewsHeading}>Course&rsquo;s Reviews</h2>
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
