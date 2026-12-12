export {};

const baseReview = {
  id: 101,
  author_name: "Maria Santos",
  author_avatar_url: null,
  author_id: "22222222-2222-4222-8222-222222222222",
  student_id: "ID 122",
  course_id: 11,
  course_name: "CSSWENG",
  course_type: "Major",
  review_title: "Great foundational software engineering class",
  review_body: "Learned agile sprints, testing strategies, and team collaboration.",
  review_date: "2026-11-20",
  review_tags: ["#Coding", "#ProjectHeavy"],
  review_difficulty: 6,
  review_upvotes: 5,
  is_demo: false,
};

const courses = [
  { id: 11, course_code: "CSSWENG", course_name: "Software Engineering", college_name: "College of Computer Studies", course_desc: "Software development", course_rev_tot: 2, is_demo: false },
  { id: 12, course_code: "CCINFOM", course_name: "Database Systems", college_name: "College of Computer Studies", course_desc: "Databases", course_rev_tot: 1, is_demo: false },
  { id: 13, course_code: "CSALGCM", course_name: "Algorithms and Complexity", college_name: "College of Computer Studies", course_desc: "Algorithms and complexity theory", course_rev_tot: 0, is_demo: false },
];
const reviews = [
  baseReview,
  { ...baseReview, id: 102, author_name: "Carlos Reyes", student_id: "ID 124", review_title: "Useful team projects", review_body: "Practice sprint planning", review_tags: ["#Teamwork"], review_date: "2026-11-19" },
  { ...baseReview, id: 103, course_id: 12, course_name: "CCINFOM", author_name: "Ana Cruz", student_id: "ID 125", review_title: "Solid SQL preparation", review_body: "Practice joins", review_tags: ["#SQL"], review_date: "2026-11-18" },
];

function mockCatalog() {
  cy.intercept("GET","**/rest/v1/course_catalog*",(req) => {
      const id = req.query.id;
      if (id) {
        req.alias = "getCourseDetail";
        const match = courses.find(course => `eq.${course.id}` === id) ?? null;
        const acceptHeader = req.headers.accept ?? "";
        const isSingle =
          typeof acceptHeader === "string" && acceptHeader.includes("application/vnd.pgrst.object+json");
        req.reply({
          statusCode: 200,
          body: isSingle ? match : match ? [match] : [],
        });
      } else {
        req.alias = "getCourseCatalog";

        req.reply({statusCode: 200,body: courses,});
      }
    }
  );

  cy.intercept("GET","**/rest/v1/course_prerequisites*",{
    statusCode: 200,
    body: [],
  }).as("getCoursePrerequisites");

  cy.intercept("GET", "**/rest/v1/original_merged_courses*", { statusCode: 200, body: [] });

  cy.intercept("GET","**/rest/v1/review_catalog*",(req) => {
      const id = req.query.id;
      const courseId = req.query.course_id;

      req.alias = "getReviews";

      req.reply({statusCode: 200,
        body: reviews.filter(review =>(!id || `eq.${review.id}` === id) &&(!courseId ||
          `eq.${review.course_id}` === courseId)),});
    }
  );

  cy.intercept( "POST","**/rest/v1/rpc/get_review_vote_states*",
    {
      statusCode: 200,
      body: reviews.map(review => ({
        review_id: review.id,upvotes: 
        review.review_upvotes,
        voted: false,can_vote: true,
      })),
    }
  ).as("getVoteStates");
}

function visitCourses() {
  cy.visit("/courses");
  cy.wait("@getCourseCatalog", {timeout: 15000});
  cy.get('[aria-label="View reviews for CSSWENG"]').should("be.visible");
}

function selectCourse(code: string, id: number) {
  cy.get(`[aria-label="View reviews for ${code}"]`).should("be.visible").click();
  cy.location("pathname").should("match", /^\/courses\/view\/?$/);
  cy.location("search").should("eq", `?id=${id}`);
  cy.wait("@getCourseDetail").its("response.statusCode").should("eq", 200);
  cy.wait("@getReviews").its("response.statusCode").should("eq", 200);
  cy.get("#course-heading", { timeout: 10000 }).should("be.visible");
}

describe("Courses List Page", () => {
  beforeEach(() => {
    cy.mockSupabaseSession();
    mockCatalog();
  });

  it("3-1: displays course code, college and review count", () => {
    visitCourses();
    courses.forEach(course => {
      cy.get(`[aria-label="View reviews for ${course.course_code}"]`).within(() => {
        cy.contains(course.course_code).should("be.visible");
        cy.contains(course.college_name).should("be.visible");
        cy.contains(`${course.course_rev_tot} reviews`).should("be.visible");
      });
    });
  });

  it("3-2: displays the correct review counts", () => {
    visitCourses();
    courses.forEach(course => {
      cy.get(`[aria-label="View reviews for ${course.course_code}"]`).find("strong")
        .should("have.text", String(reviews.filter(review => review.course_id === course.id).length));
    });
  });

  it("3-3: redirects to the selected course review page", () => {
    visitCourses();
    selectCourse("CSSWENG", 11);
    cy.contains("h1", "Software Engineering", {timeout: 15000}).should("be.visible");
  });

  it("3-4: displays an empty review state for a course with zero reviews", () => {
    visitCourses();
    selectCourse("CSALGCM", 13);
    cy.contains("h1", "Algorithms and Complexity").should("be.visible");
    cy.contains("No reviews yet for this course.").should("be.visible");
    cy.get('ol[aria-label="Reviews"]').should("not.exist");
  });

  it("3-5: displays exactly one review and its count", () => {
    visitCourses();
    selectCourse("CCINFOM", 12);
    cy.contains("h1", "Database Systems").should("be.visible");
    cy.contains("span", /^1 review$/).should("be.visible");
    cy.get('ol[aria-label="Reviews for CCINFOM"] article').should("have.length", 1);
  });

  it("3-6: displays multiple reviews and the correct count", () => {
    visitCourses();
    selectCourse("CSSWENG", 11);
    cy.contains("span", /^2 reviews$/).should("be.visible");
    cy.get('ol[aria-label="Reviews for CSSWENG"] article').should("have.length", 2); 
  });

  it("3-7: returns to Courses using Back to courses", () => {
    visitCourses();
    selectCourse("CSSWENG", 11);
    cy.contains("a", "Back to courses").click();
    cy.location("pathname").should("match", /^\/courses\/?$/);
  });

  it("3-8: displays an empty state when the course catalog is empty", () => {
    cy.intercept("GET", "**/rest/v1/course_catalog*", { statusCode: 200, body: [] }).as("getEmptyCatalog");
    cy.visit("/courses");
    cy.wait("@getEmptyCatalog");
    cy.contains('[role="status"]', "No courses match your search.").should("be.visible");
    cy.get('a[aria-label^="View reviews for"]').should("not.exist");
  });
});
