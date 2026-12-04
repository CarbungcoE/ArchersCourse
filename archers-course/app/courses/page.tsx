import type { Metadata } from "next";
import { getCourseCatalog } from "@/data/course-catalog.server";
import CoursePageAccount from "./course-page-account";
import { isPagesBuild } from "@/utils/deployment";
import LiveCourses from "./live-courses";
import CoursesList from "./courses-list";

export const metadata: Metadata = { title: "Courses | ArchersCourse" };

export default async function CoursesPage() {
  return (
    <CoursePageAccount activePage="courses">
      {isPagesBuild ? <LiveCourses /> : <CoursesList courses={await getCourseCatalog()} />}
    </CoursePageAccount>
  );
}
