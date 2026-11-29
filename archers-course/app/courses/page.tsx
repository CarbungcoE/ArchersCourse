import type { Metadata } from "next";
import { getCourseCatalog } from "@/data/course-catalog.server";
import CoursePageAccount from "./course-page-account";
import CoursesList from "./courses-list";

export const metadata: Metadata = { title: "Courses | ArchersCourse" };
export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const courses = await getCourseCatalog();

  return (
    <CoursePageAccount activePage="courses">
      <CoursesList courses={courses} />
    </CoursePageAccount>
  );
}
