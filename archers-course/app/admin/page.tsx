import type { Metadata } from "next";
import CoursePageAccount from "../courses/course-page-account";
import AdminManagement from "./admin-management";

export const metadata: Metadata = { title: "Admin Management | ArchersCourse" };

export default function AdminPage() {
  return (
    <CoursePageAccount activePage="admin">
      <AdminManagement />
    </CoursePageAccount>
  );
}
