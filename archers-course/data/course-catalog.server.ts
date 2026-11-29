import { mockCourses, type Course } from "@/data/mock-courses";
import { createClient } from "@/utils/supabase/server";

export async function getCourseCatalog(): Promise<Course[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return [...mockCourses];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_catalog")
    .select("id, course_code, college_name, course_rev_tot, is_demo")
    .order("course_code");

  if (error) {
    throw new Error(`Failed to load the course catalog: ${error.message}`);
  }

  return data.map((course) => {
    if (
      course.id === null ||
      course.course_code === null ||
      course.college_name === null ||
      course.course_rev_tot === null ||
      course.is_demo === null
    ) {
      throw new Error("The course catalog returned an incomplete course row.");
    }

    return {
      id: String(course.id),
      code: course.course_code,
      college: course.college_name,
      reviewCount: course.course_rev_tot,
      isDemo: course.is_demo,
    };
  });
}
