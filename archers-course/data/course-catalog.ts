import type { Database } from "@/utils/supabase/database.types";
import type { Course } from "./mock-courses";

type CourseCatalogRow = Pick<
  Database["public"]["Views"]["course_catalog"]["Row"],
  "id" | "course_name" | "course_code" | "college_name" | "course_desc" | "course_rev_tot" | "is_demo"
>;

export function mapCourseCatalogRow(row: CourseCatalogRow): Course {
  if (
    row.id === null ||
    row.course_name === null ||
    row.course_code === null ||
    row.college_name === null ||
    row.course_desc === null ||
    row.course_rev_tot === null ||
    row.is_demo === null
  ) {
    throw new Error("The course catalog returned an incomplete course row.");
  }

  return {
    id: String(row.id),
    name: row.course_name,
    code: row.course_code,
    college: row.college_name,
    description: row.course_desc,
    reviewCount: row.course_rev_tot,
    isDemo: row.is_demo,
  };
}
