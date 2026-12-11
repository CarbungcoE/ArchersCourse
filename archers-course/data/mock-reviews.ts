export type Review = {
  id: string;
  courseId: string;
  author: string;
  authorId?: string | null;
  avatarUrl?: string | null;
  studentId: string;
  date: string;
  course: string;
  title: string;
  courseType: string;
  difficulty: number;
  workload?: number | null;
  body: string;
  upvotes: number;
  tags: readonly string[];
  isDemo: boolean;
};

export const mockReviews: readonly Review[] = [
  {
    id: "database-systems",
    courseId: "CCINFOM",
    author: "DELA CRUZ, Mika A.",
    studentId: "ID 124",
    date: "2026-01-01",
    course: "Introduction to Database SQL",
    title: "The labs made it click",
    courseType: "Computer Science - General",
    difficulty: 7,
    body: "Try every SQL query on a small dataset before you submit the lab. Joins and aggregation were easier once I could predict the result by hand. The group project takes longer than the individual assignments because you have to agree on the schema first. We set aside time to check the constraints and it saved us a lot of rework toward the end of the term.",
    upvotes: 1,
    tags: ["#SQL", "#Hands-on", "#GroupProject"],
    isDemo: true,
  },
  {
    id: "software-engineering",
    courseId: "CSSWENG",
    author: "VILLANUEVA, Joaquin Sebastian M.",
    studentId: "ID 124",
    date: "2025-12-08",
    course: "Software Engineering",
    title: "Keep the group project small",
    courseType: "Computer Science - General",
    difficulty: 6,
    body: "Choose a project you can demonstrate in a few minutes. We spent the first sprint getting everyone set up and agreeing on what the app needed to do, which gave us time for meaningful testing later. Splitting work by feature helped us avoid lengthy handoffs. Make the demo part of your weekly check-in so the whole team knows what is ready and what still needs attention.",
    upvotes: 6,
    tags: ["#GroupProject", "#OneMajorProject", "#Documentation"],
    isDemo: true,
  },
];
