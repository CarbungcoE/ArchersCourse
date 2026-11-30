export type ReviewCourseOption = {
  id: number;
  college_id: number;
  course_name: string;
  course_code: string;
};

export type ReviewCollegeOption = { id: number; college_name: string };
export type ReviewSelection = { courseId: string; collegeId: string };

export function coursesForCollege(courses: readonly ReviewCourseOption[], collegeId: string) {
  return collegeId ? courses.filter((course) => String(course.college_id) === collegeId) : courses;
}

export function selectReviewCourse(courses: readonly ReviewCourseOption[], courseId: string): ReviewSelection {
  const course = courses.find((option) => String(option.id) === courseId);
  return course ? { courseId: String(course.id), collegeId: String(course.college_id) } : { courseId: "", collegeId: "" };
}

export function selectReviewCollege(courses: readonly ReviewCourseOption[], selection: ReviewSelection, collegeId: string): ReviewSelection {
  const courseStillVisible = coursesForCollege(courses, collegeId).some((course) => String(course.id) === selection.courseId);
  return { collegeId, courseId: courseStillVisible ? selection.courseId : "" };
}
