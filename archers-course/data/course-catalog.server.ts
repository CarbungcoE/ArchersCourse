import { mockCourses, type Course } from "@/data/mock-courses";
import { mockReviews } from "@/data/mock-reviews";
import { isPagesBuild } from "@/utils/deployment";
import { createClient } from "@/utils/supabase/server";
import { fetchCourseCatalog, mapCourseCatalogRow } from "./course-catalog";
import { loadCourseLinks, type CourseLinks } from "./course-links";

export async function getCourseCatalog(): Promise<Course[]> {
  if (isPagesBuild || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return [...mockCourses];
  }

  return fetchCourseCatalog(await createClient());
}

export async function getCourseByIdentifier(identifier: string): Promise<Course | null> {
  if (isPagesBuild || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    const listedCourse = mockCourses.find(({ id, code }) => id === identifier || code === identifier);
    if (listedCourse) return { ...listedCourse, name: listedCourse.name ?? listedCourse.code };

    const reviews = mockReviews.filter(({ courseId }) => courseId === identifier);
    const firstReview = reviews[0];
    if (!firstReview) return null;

    return {
      id: identifier,
      name: firstReview.course,
      code: identifier,
      college: "College of Computer Studies",
      reviewCount: reviews.length,
      isDemo: reviews.every(({ isDemo }) => isDemo),
    };
  }

  const supabase = await createClient();
  const courseQuery = supabase
    .from("course_catalog")
    .select("id, course_name, course_code, college_name, course_desc, course_rev_tot, is_demo");
  const result = /^[1-9]\d*$/.test(identifier)
    ? await courseQuery.eq("id", Number(identifier)).maybeSingle()
    : await courseQuery.eq("course_code", identifier).maybeSingle();

  if (result.error) {
    throw new Error(`Failed to load course ${identifier}: ${result.error.message}`);
  }

  return result.data ? mapCourseCatalogRow(result.data) : null;
}

export async function getCourseLinks(courseId: string): Promise<CourseLinks> {
  if (isPagesBuild || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return { prerequisites: [], requiredFor: [], originalCourses: [] };
  }
  return loadCourseLinks(await createClient(), courseId);
}
