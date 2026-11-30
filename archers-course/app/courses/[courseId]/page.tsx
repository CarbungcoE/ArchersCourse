import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourseByIdentifier } from "@/data/course-catalog.server";
import { mockCourses } from "@/data/mock-courses";
import { getReviewsForCourse } from "@/data/reviews.server";
import { DemoBadge } from "@/app/components/demo-badge";
import { ReviewCard } from "@/app/home/review-card";
import { mockCourses } from "@/data/mock-courses";
import { isPagesBuild } from "@/utils/deployment";
import CoursePageAccount from "../course-page-account";
import styles from "../courses.module.css";

export const metadata: Metadata = { title: "Course reviews | ArchersCourse" };

export function generateStaticParams() {
  return isPagesBuild ? mockCourses.map(({ id }) => ({ courseId: id })) : [];
}

export default async function CourseDetailPage({ params }: PageProps<"/courses/[courseId]">) {
  const { courseId } = await params;
  const course = await getCourseByIdentifier(courseId);
  if (!course) notFound();

  const reviews = await getReviewsForCourse(course.id);

  return (
    <CoursePageAccount activePage="courses">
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
                <ReviewCard review={review} voted={false} />
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.emptyCourses} role="status">No reviews yet for this course.</p>
        )}
      </section>
    </CoursePageAccount>
  );
}
