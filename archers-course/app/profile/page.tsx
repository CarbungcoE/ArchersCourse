import type { Metadata } from "next";
import CoursePageAccount from "../courses/course-page-account";
import ProfilePage from "./profile-page";

export const metadata: Metadata = { title: "Profile | ArchersCourse" };

export default function Page() {
  return (
    <CoursePageAccount activePage="profile">
      <ProfilePage />
    </CoursePageAccount>
  );
}
