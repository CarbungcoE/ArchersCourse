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
  cy.intercept(
    "GET",
    "**/rest/v1/course_catalog*",
    (req) => {
      const id = req.query.id;
      const code = req.query.course_code;

      const result = courses.filter(course =>
        (!id || `eq.${course.id}` === id) &&
        (!code || `eq.${course.course_code}` === code)
      );

      req.reply({
        statusCode: 200,
        body: result,
      });
    }
  ).as("getCourseCatalog");

  cy.intercept(
    "GET",
    "**/rest/v1/review_catalog*",
    (req) => {
      const id = req.query.id;
      const courseId = req.query.course_id;

      const result = reviews.filter(review =>
        (!id || `eq.${review.id}` === id) &&
        (!courseId ||
          `eq.${review.course_id}` === courseId)
      );

      req.reply({
        statusCode: 200,
        body: result,
      });
    }
  ).as("getReviews");

  cy.intercept(
    "POST",
    "**/rest/v1/rpc/get_review_vote_states*",
    {
      statusCode: 200,
      body: reviews.map(review => ({
        review_id: review.id,
        upvotes: review.review_upvotes,
        voted: false,
        can_vote: true,
      })),
    }
  ).as("getVoteStates");
}

function visitHome() {
  cy.visit("/home");
  cy.wait("@getReviews");
  cy.get('ol[aria-label="Course reviews"] article').should("have.length", reviews.length);
}

function search(value: string) {
  cy.get('input[aria-label="Search ArchersCourse"]').clear().type(value, { delay: 0 });
}

function expectReviews(ids: number[]) {
  cy.get('ol[aria-label="Course reviews"] article').should("have.length", ids.length);
  ids.forEach(id => cy.get(`article[aria-labelledby="review-${id}"]`).should("be.visible"));
}

function expectNoReviews() {
  cy.contains('[role="status"]', "No reviews match your search.").should("be.visible");
  cy.get('ol[aria-label="Course reviews"] article').should("not.exist");
}

function clickNav(label: string) {
  cy.get('nav[aria-label="Main navigation"] a').filter(":visible").contains(new RegExp(`^${label}$`)).click();
}

function mockVotes() {
  let upvotes = 5;
  let voted = false;
  cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", (req) => {
    req.reply({ statusCode: 200, body: reviews.map(review => ({ review_id: review.id, upvotes: review.id === 101 ? upvotes : review.review_upvotes, voted: review.id === 101 && voted, can_vote: true })) });
  }).as("getVoteStates");
  cy.intercept("POST", "**/rest/v1/rpc/set_review_vote*", (req) => {
    expect(req.body).to.deep.equal({ p_review_id: 101, p_upvoted: true });
    upvotes += 1;
    voted = true;
    req.reply({ statusCode: 200, body: [{ review_id: 101, upvotes, voted, can_vote: true }] });
  }).as("setReviewVote");
}

function upvote() {
  cy.wait("@getVoteStates");
  cy.get('article[aria-labelledby="review-101"]').contains("button", "5 upvotes")
    .should("have.attr", "aria-pressed", "false").and("not.be.disabled").click();
  cy.wait("@setReviewVote");
  cy.get('article[aria-labelledby="review-101"]').contains("button", "6 upvotes")
    .should("have.attr", "aria-pressed", "true");
}

describe("Shared Components", () => {
  beforeEach(() => {
    cy.mockSupabaseSession();
    mockCatalog();
    cy.intercept("GET", "**/rest/v1/course_requests*", { statusCode: 200, body: [] }).as("getMyCourseRequests");
  });

  it("7-1: navigates to Home with newest reviews first", () => {
    cy.visit("/courses");
    clickNav("Home");
    cy.location("pathname").should("match", /^\/home\/?$/);
    cy.get('ol[aria-label="Course reviews"] article').should("have.length", 3);
    cy.get('ol[aria-label="Course reviews"] time').then($times => {
      const dates = Array.from($times, time => time.getAttribute("datetime"));
      expect(dates).to.deep.equal(reviews.map(review => review.review_date));
    });
  });

  it("67-2: navigates to Courses and displays the catalog", () => {
    visitHome();
    clickNav("Courses");
    cy.location("pathname").should("match", /^\/courses\/?$/);
    cy.get('a[aria-label^="View reviews for"]').should("have.length", 3);
  });

  it("7-3: navigates to Add a Course", () => {
    visitHome();
    clickNav("Add a Course");
    cy.location("pathname").should("match", /^\/courses\/add-course\/?$/);
    cy.contains("h1", /request to add a course/i).should("be.visible");
  });

  it("7-4: navigates to New Course Review", () => {
    visitHome();
    cy.contains("a", "New Course Review").filter(":visible").click();
    cy.location("pathname").should("match", /^\/courses\/new-review\/?$/);
    cy.contains("h1", "Create Course Review").should("be.visible");
  });

  it("7-5: highlights the active navigation link", () => {
    visitHome();
    ["Home", "Courses", "Add a Course"].forEach(label => {
      clickNav(label);
      cy.get('nav[aria-label="Main navigation"] a[aria-current="page"]').filter(":visible").should("have.length", 1).and("contain.text", label);
    });
  });

  it("7-6: searches by course name", () => {
    visitHome();
    search("CSSWENG");
    expectReviews([101, 102]);
  });

  it("7-7: searches by student name", () => {
    visitHome();
    search("Maria Santos");
    expectReviews([101]);
  });

  it("7-8: searches by tags", () => {
    visitHome();
    search("#SQL");
    expectReviews([103]);
  });

  it("7-9: searches by review title", () => {
    visitHome();
    search("foundational");
    expectReviews([101]);
  });

  it("7-10: searches by description", () => {
    visitHome();
    search("sprint");
    expectReviews([101, 102]);
  });

  it("7-11: searches by date", () => {
    visitHome();
    search("2026-11-20");
    expectNoReviews();
  });

  it("7-12: searches by student ID", () => {
    visitHome();
    search("ID 122");
    expectNoReviews();
  });

  it("7-13: upvotes a review and highlights the button", () => {
    mockVotes();
    visitHome();
    upvote();
  });

  it("7-14: retains an upvote after refresh", () => {
    mockVotes();
    visitHome();
    upvote();
    cy.reload();
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");
    cy.get('article[aria-labelledby="review-101"]').contains("button", "6 upvotes").should("have.attr", "aria-pressed", "true");
  });

  it("7-15: displays no results for a nonexistent keyword", () => {
    visitHome();
    search("zzzz9999");
    expectNoReviews();
  });

  it("7-16: ignores letter casing", () => {
    visitHome();
    search("cssweng");
    expectReviews([101, 102]);
    search("CSSWENG");
    expectReviews([101, 102]);
  });

  it("7-17: ignores leading and trailing spaces", () => {
    visitHome();
    search("CSSWENG");
    expectReviews([101, 102]);
    search("  CSSWENG  ");
    expectReviews([101, 102]);
  });

  it("7-18: displays no courses for an unmatched search", () => {
    cy.visit("/courses");
    cy.wait("@getCourseCatalog");
    cy.get('a[aria-label^="View reviews for"]').should("have.length", 3);
    search("zzzz9999");
    cy.contains('[role="status"]', "No courses match your search.").should("be.visible");
    cy.get('a[aria-label^="View reviews for"]').should("not.exist");
  });
});
