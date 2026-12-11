import { DEFAULT_MOCK_USER } from "../support/commands";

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

describe("Home Page", () => {
  it("2-1: blocks unauthenticated access to /home and redirects to /", () => {
    cy.clearSupabaseSession();

    cy.visit("/home");

    cy.location("pathname").should("eq", "/");
    cy.contains("Welcome to ArchersCourse").should("be.visible");
    cy.contains("button", /continue with google/i).should("be.visible");
  });

  it("2-2: renders review cards with author, student ID, title, difficulty, body, tags, and upvote count", () => {
    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [
        baseReview,
        {
          ...baseReview,
          id: 102,
          author_name: "Carlos Reyes",
          student_id: "ID 124",
          course_id: 12,
          course_name: "CCINFOM",
          review_title: "Solid SQL and normalization prep",
          review_body: "Focus on ER diagrams early and practice joins every week.",
          review_tags: ["#SQL", "#HandsOn"],
          review_difficulty: 7,
          review_upvotes: 12,
        },
      ],
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [
        { review_id: 101, upvotes: 5, voted: false, can_vote: true },
        { review_id: 102, upvotes: 12, voted: false, can_vote: true },
      ],
    }).as("getVoteStates");

    cy.visit("/home");
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.get('ol[aria-label="Course reviews"]').within(() => {
      cy.contains("article", baseReview.review_title).within(() => {
        cy.contains(baseReview.author_name).should("be.visible");
        cy.contains(baseReview.student_id).should("be.visible");
        cy.contains(baseReview.review_title).should("be.visible");
        cy.contains(`Difficulty Level ${baseReview.review_difficulty}/10`).should("be.visible");
        cy.contains(baseReview.review_body).should("be.visible");
        cy.get('ul[aria-label="Tags"]').within(() => {
          cy.contains("li", "#Coding").should("be.visible");
          cy.contains("li", "#ProjectHeavy").should("be.visible");
        });
        cy.contains("button", "5 upvotes").should("be.visible");
      });
    });
  });

  it("2-3: increments upvote count by 1 and persists across reload", () => {
    let upvotes = 5;
    let voted = false;

    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", (req) => {
      req.reply({
        statusCode: 200,
        body: [{ ...baseReview, review_upvotes: upvotes }],
      });
    }).as("getReviews");

    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", (req) => {
      req.reply({
        statusCode: 200,
        body: [{ review_id: 101, upvotes, voted, can_vote: true }],
      });
    }).as("getVoteStates");

    cy.intercept("POST", "**/rest/v1/rpc/set_review_vote*", (req) => {
      expect(req.body).to.deep.equal({ p_review_id: 101, p_upvoted: true });
      upvotes += 1;
      voted = true;
      req.reply({
        statusCode: 200,
        body: [{ review_id: 101, upvotes, voted, can_vote: true }],
      });
    }).as("setReviewVote");

    cy.visit("/home");
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.contains("button", "5 upvotes")
      .should("have.attr", "aria-pressed", "false")
      .and("not.be.disabled")
      .click();

    cy.wait("@setReviewVote");
    cy.contains("button", "6 upvotes").should("have.attr", "aria-pressed", "true");

    cy.reload();
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.contains("button", "6 upvotes").should("have.attr", "aria-pressed", "true");
  });

  it("2-4: removes an existing upvote and persists decreased count across reload", () => {
    let upvotes = 6;
    let voted = true;

    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", (req) => {
      req.reply({
        statusCode: 200,
        body: [{ ...baseReview, review_upvotes: upvotes }],
      });
    }).as("getReviews");

    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", (req) => {
      req.reply({
        statusCode: 200,
        body: [{ review_id: 101, upvotes, voted, can_vote: true }],
      });
    }).as("getVoteStates");

    cy.intercept("POST", "**/rest/v1/rpc/set_review_vote*", (req) => {
      expect(req.body).to.deep.equal({ p_review_id: 101, p_upvoted: false });
      upvotes -= 1;
      voted = false;
      req.reply({
        statusCode: 200,
        body: [{ review_id: 101, upvotes, voted, can_vote: true }],
      });
    }).as("setReviewVote");

    cy.visit("/home");
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.contains("button", "6 upvotes")
      .should("have.attr", "aria-pressed", "true")
      .and("not.be.disabled")
      .click();

    cy.wait("@setReviewVote");
    cy.contains("button", "5 upvotes").should("have.attr", "aria-pressed", "false");

    cy.reload();
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.contains("button", "5 upvotes").should("have.attr", "aria-pressed", "false");
  });

  it("2-5: filters reviews by search query and shows empty search message", () => {
    const sqlReview = {
      ...baseReview,
      id: 102,
      author_name: "Carlos Reyes",
      student_id: "ID 124",
      course_id: 12,
      course_name: "CCINFOM",
      review_title: "Solid SQL and normalization prep",
      review_body: "Focus on ER diagrams early and practice joins every week.",
      review_tags: ["#SQL", "#HandsOn"],
      review_difficulty: 7,
      review_upvotes: 12,
    };

    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [baseReview, sqlReview],
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [
        { review_id: 101, upvotes: 5, voted: false, can_vote: true },
        { review_id: 102, upvotes: 12, voted: false, can_vote: true },
      ],
    }).as("getVoteStates");

    cy.visit("/home");
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.get('input[placeholder="Search ArchersCourse"]').type("sql");
    cy.contains("article", sqlReview.review_title).should("be.visible");
    cy.contains("article", baseReview.review_title).should("not.exist");

    cy.get('input[placeholder="Search ArchersCourse"]').clear().type("nonexistent-query");
    cy.get('[role="status"]').should("be.visible").and("contain.text", "No reviews match your search.");
  });

  it("2-6: displays empty state when no reviews exist", () => {
    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [],
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [],
    }).as("getVoteStates");

    cy.visit("/home");
    cy.wait("@getReviews");

    cy.get('[role="status"]')
      .should("be.visible")
      .and("contain.text", "No reviews yet. Be the first to review a course.");
  });

  it("2-7: disables upvoting on the user's own review", () => {
    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [{ ...baseReview, author_id: DEFAULT_MOCK_USER.id, review_upvotes: 3 }],
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [{ review_id: 101, upvotes: 3, voted: false, can_vote: false }],
    }).as("getVoteStates");
    cy.intercept("POST", "**/rest/v1/rpc/set_review_vote*", {
      statusCode: 403,
      body: { code: "42501" },
    }).as("setReviewVote");

    cy.visit("/home");
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.contains("button", "3 upvotes")
      .should("be.disabled")
      .and("have.attr", "title", "You cannot upvote your own review.");
    cy.get("@setReviewVote.all").should("have.length", 0);
  });

  it("2-8: shows load error on feed failure and recovers on Try again", () => {
    let shouldFailFeed = true;

    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", (req) => {
      if (shouldFailFeed) {
        req.reply({ statusCode: 500, body: { message: "Feed unavailable" } });
        return;
      }
      req.reply({ statusCode: 200, body: [baseReview] });
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [{ review_id: 101, upvotes: 5, voted: false, can_vote: true }],
    }).as("getVoteStates");

    cy.visit("/home");
    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Unable to load reviews. Please try again.")
      .then(() => {
        shouldFailFeed = false;
      });

    cy.contains("button", "Try again").click();
    cy.wait("@getReviews");
    cy.contains("article", baseReview.review_title).should("be.visible");
  });

  it("2-9: preserves vote count and shows error alert when saving upvote fails", () => {
    cy.mockSupabaseSession();
    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [baseReview],
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [{ review_id: 101, upvotes: 5, voted: false, can_vote: true }],
    }).as("getVoteStates");
    cy.intercept("POST", "**/rest/v1/rpc/set_review_vote*", {
      statusCode: 500,
      body: { message: "Vote failed" },
    }).as("setReviewVote");

    cy.visit("/home");
    cy.wait("@getReviews");
    cy.wait("@getVoteStates");

    cy.contains("button", "5 upvotes").click();
    cy.wait("@setReviewVote");

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Unable to save your upvote. Please try again.");
    cy.contains("button", "5 upvotes").should("have.attr", "aria-pressed", "false");
  });
});
