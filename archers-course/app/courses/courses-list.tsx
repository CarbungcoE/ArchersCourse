"use client";

import Link from "next/link";
import { courseHref } from "@/utils/detail-links";
import { filterCourses, type Course } from "@/data/mock-courses";
import { DemoBadge } from "../components/demo-badge";
import { HomeIcon } from "../home/home-controls";
import { useHomeSearch } from "../home/home-feed";
import styles from "./courses.module.css";

export default function CoursesList({ courses: allCourses }: { courses: readonly Course[] }) {
  const { query } = useHomeSearch();
  const courses = filterCourses(allCourses, query);

  return (
    <section className={styles.coursesContent} aria-labelledby="courses-heading">
      <h1 id="courses-heading" className="sr-only">Courses</h1>
      {courses.length ? (
        <ol className={styles.courseList}>
          {courses.map((course) => (
            <li key={course.id}>
              <Link href={courseHref(course.id)} className={styles.courseCard}
                data-demo={course.isDemo ? "true" : undefined}
                aria-label={`View reviews for ${course.code}${course.isDemo ? ", Demo" : ""}`}>
                <span className={styles.courseDetails}>
                  <span className={styles.courseTitle}>
                    <span className={styles.courseCode}>{course.code}</span>
                    {course.isDemo && <DemoBadge />}
                  </span>
                  <span className={styles.college}>
                    <HomeIcon name="book" />
                    {course.college}
                  </span>
                </span>
                <span className={styles.reviewCount}>
                  <strong>{course.reviewCount}</strong>
                  <span> reviews</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.emptyCourses} role="status">No courses match your search.</p>
      )}
    </section>
  );
}
