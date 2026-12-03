import { Suspense } from "react";
import type { Metadata } from "next";
import CoursePageAccount from "@/app/courses/course-page-account";
import DetailView from "./detail-view";

export const metadata: Metadata = { title: "Review details | ArchersCourse" };

export default function Page() {
  return <CoursePageAccount activePage="courses">
    <Suspense fallback={<p role="status">Loading review…</p>}><DetailView /></Suspense>
  </CoursePageAccount>;
}
