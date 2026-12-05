import { Suspense } from "react";
import type { Metadata } from "next";
import CoursePageAccount from "@/app/courses/course-page-account";
import ReviewEditor from "./review-editor";

export const metadata: Metadata = { title: "Edit review | ArchersCourse" };

export default function Page() {
  return <CoursePageAccount activePage="my-reviews">
    <Suspense fallback={<p role="status">Loading review…</p>}><ReviewEditor /></Suspense>
  </CoursePageAccount>;
}
