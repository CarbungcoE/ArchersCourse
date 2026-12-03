import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCourseByIdentifier } from "@/data/course-catalog.server";
import { mockCourses } from "@/data/mock-courses";
import { getReviewsForCourse } from "@/data/reviews.server";
import { isPagesBuild } from "@/utils/deployment";
import CoursePageAccount from "../course-page-account";

import CourseDetail from "../course-detail";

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
      <CourseDetail course={course} reviews={reviews} />
    </CoursePageAccount>
  );
}
