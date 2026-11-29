export type Course = {
  id: string;
  name?: string;
  code: string;
  college: string;
  description?: string;
  reviewCount: number;
  isDemo: boolean;
};

export const mockCourses: readonly Course[] = [
  {
    id: "ccicomp",
    code: "CCICOMP",
    college: "College of Computer Studies",
    reviewCount: 10,
    isDemo: true,
  },
  {
    id: "ccdsalg",
    code: "CCDSALG",
    college: "College of Computer Studies",
    reviewCount: 12,
    isDemo: true,
  },
  {
    id: "CCINFOM",
    name: "Introduction to Database SQL",
    code: "CCINFOM",
    college: "College of Computer Studies",
    reviewCount: 1,
    isDemo: true,
  },
  {
    id: "CSARCH1",
    name: "Computer Architecture 1",
    code: "CSARCH1",
    college: "College of Computer Studies",
    reviewCount: 0,
    isDemo: true,
  },
  {
    id: "CSSWENG",
    name: "Software Engineering",
    code: "CSSWENG",
    college: "College of Computer Studies",
    reviewCount: 1,
    isDemo: true,
  },
];

export function filterCourses(courses: readonly Course[], search: string): Course[] {
  const query = search.trim().toLowerCase();
  if (!query) return [...courses];

  return courses.filter(({ code, college }) => `${code} ${college}`.toLowerCase().includes(query));
}
