import { DEFAULT_MOCK_USER } from "../support/commands";

const mockCourses = [
  {
    id: 11,
    college_id: 1,
    course_name: "Software Engineering",
    course_code: "CSSWENG",
  },
  {
    id: 12,
    college_id: 1,
    course_name: "Information Management",
    course_code: "CCINFOM",
  },
  {
    id: 21,
    college_id: 2,
    course_name: "Engineering Mechanics",
    course_code: "ENGMECH",
  },
];

function visitNewReviewPage() {
  cy.visit("/courses/new-review");
  // HomeFeed remounts its children once profileUserId resolves and ProfileCompletion loads user_profiles.
  cy.wait("@getUserProfile");
  cy.contains("label", "Course Name").find("select option").should("have.length.greaterThan", 1);
  cy.contains("label", "College").find("select option").should("have.length.greaterThan", 1);
}

function getRatingCombobox(label: "Difficulty Rating" | "Workload Rating") {
  return cy
    .contains("span", label)
    .invoke("attr", "id")
    .then((id) => {
      expect(typeof id === "string" && id.length > 0, `label "${label}" should have an "id" attribute`).to.equal(true);
      return cy.get(`button[role="combobox"][aria-labelledby="${id}"]`);
    });
}

describe("New Course Review Page", () => {
  beforeEach(() => {
    cy.mockSupabaseSession();

    cy.intercept("GET", "**/rest/v1/courses*", (req) => {
      const acceptHeader = req.headers.accept ?? "";
      const isSingleRowLookup =
        (typeof acceptHeader === "string" && acceptHeader.includes("application/vnd.pgrst.object+json")) ||
        req.url.includes("id=eq.");

      if (isSingleRowLookup) {
        req.reply({ statusCode: 200, body: { id: 11 } });
        return;
      }

      req.reply({ statusCode: 200, body: mockCourses });
    }).as("getCourses");

    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [],
    }).as("getReviews");

    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [],
    }).as("getVoteStates");

    cy.intercept("GET", "**/rest/v1/course_catalog*", {
      statusCode: 200,
      body: [],
    }).as("getCourseCatalog");
  });

  it("4-1: submits a valid review with tags and redirects to /home/", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 501 },
    }).as("createReview");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('input[placeholder="Set Review Title"]').type("Helpful software engineering labs");

    getRatingCombobox("Difficulty Rating").click();
    cy.get('ul[role="listbox"]').contains('li[role="option"]', "7").click();

    getRatingCombobox("Workload Rating").click();
    cy.get('ul[role="listbox"]').contains('li[role="option"]', "5").click();

    cy.get('textarea[placeholder="What do you wanna let others know?"]').type(
      "Start the sprint backlog early and write tests as you build.",
    );
    cy.get('input[placeholder="#Example_tag, #example_tag_2"]').type("#ProjectHeavy, Teamwork");

    cy.contains("button", "Create Review").click();

    cy.wait("@createReview").then((interception) => {
      expect(interception.request.body).to.deep.equal({
        user_id: DEFAULT_MOCK_USER.id,
        course_id: 11,
        review_title: "Helpful software engineering labs",
        review_body: "Start the sprint backlog early and write tests as you build.",
        review_difficulty: 7,
        review_workload: 5,
        review_tags: ["#ProjectHeavy", "#Teamwork"],
      });
    });

    cy.location("pathname").should("match", /^\/home\/?$/);
  });

  it("4-2: navigates back to /courses without sending POST when Cancel is clicked", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 501 },
    }).as("createReview");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('input[placeholder="Set Review Title"]').type("Draft review title");
    cy.get('textarea[placeholder="What do you wanna let others know?"]').type("Draft review body.");

    cy.contains("a", "Cancel").click();

    cy.location("pathname").should("match", /^\/courses\/?$/);
    cy.get("@createReview.all").should("have.length", 0);
  });

  it("4-3: blocks submission when no Course is selected", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 501 },
    }).as("createReview");

    visitNewReviewPage();

    cy.get('input[placeholder="Set Review Title"]').type("Review without course");
    cy.get('textarea[placeholder="What do you wanna let others know?"]').type("Body without course.");

    cy.contains("button", "Create Review").should("be.disabled");
    cy.contains("label", "Course Name")
      .find("select")
      .should(($el) => {
        const select = $el[0] as HTMLSelectElement;
        expect(select.validity.valueMissing).to.equal(true);
      });
    cy.get("@createReview.all").should("have.length", 0);
  });

  it("4-4: blocks submission when Review Title is missing or blank", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 501 },
    }).as("createReview");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('textarea[placeholder="What do you wanna let others know?"]').type("Body with no title.");

    cy.contains("button", "Create Review").click();
    cy.get('input[placeholder="Set Review Title"]').should(($el) => {
      const input = $el[0] as HTMLInputElement;
      expect(input.validity.valueMissing).to.equal(true);
    });

    // Whitespace-only title bypasses HTML5 required and triggers client-side validation alert.
    cy.get('input[placeholder="Set Review Title"]').type("   ");
    cy.contains("button", "Create Review").click();
    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Enter a review title of 1–120 characters.");

    cy.get("@createReview.all").should("have.length", 0);
  });

  it("4-5: blocks submission when Review body is missing or blank", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 501 },
    }).as("createReview");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('input[placeholder="Set Review Title"]').type("Title with no body");

    cy.contains("button", "Create Review").click();
    cy.get('textarea[placeholder="What do you wanna let others know?"]').should(($el) => {
      const textarea = $el[0] as HTMLTextAreaElement;
      expect(textarea.validity.valueMissing).to.equal(true);
    });

    // Whitespace-only body bypasses HTML5 required and triggers client-side validation alert.
    cy.get('textarea[placeholder="What do you wanna let others know?"]').type("   ");
    cy.contains("button", "Create Review").click();
    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Enter a review of 1–2,048 characters.");

    cy.get("@createReview.all").should("have.length", 0);
  });

  it("4-6: submits review with review_tags: [] when Tags are left empty", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 502 },
    }).as("createReview");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('input[placeholder="Set Review Title"]').type("Concise course review");
    cy.get('textarea[placeholder="What do you wanna let others know?"]').type(
      "Manageable workload with clear grading rubrics.",
    );

    cy.contains("button", "Create Review").click();

    cy.wait("@createReview").then((interception) => {
      expect(interception.request.body).to.deep.equal({
        user_id: DEFAULT_MOCK_USER.id,
        course_id: 11,
        review_title: "Concise course review",
        review_body: "Manageable workload with clear grading rubrics.",
        review_difficulty: 1,
        review_workload: 1,
        review_tags: [],
      });
    });

    cy.location("pathname").should("match", /^\/home\/?$/);
  });

  it("4-7: enforces the 2048 character review body limit", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 503 },
    }).as("createReview");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('input[placeholder="Set Review Title"]').type("Detailed course review");

    const maxBody = "a".repeat(2048);
    cy.get('textarea[placeholder="What do you wanna let others know?"]')
      .should("have.attr", "maxlength", "2048")
      .type(`${maxBody}EXTRA`, { delay: 0 })
      .should("have.value", maxBody);

    cy.contains("2,048 / 2,048 characters").should("be.visible");

    cy.contains("button", "Create Review").click();

    cy.wait("@createReview").then((interception) => {
      expect(interception.request.body.review_body).to.have.length(2048);
      expect(interception.request.body.review_body).to.equal(maxBody);
    });

    cy.location("pathname").should("match", /^\/home\/?$/);
  });

  it("4-8: shows duplicate review error (23505) and preserves user input", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 409,
      body: {
        code: "23505",
        message: "duplicate key value violates unique constraint",
      },
    }).as("createReviewDuplicate");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('input[placeholder="Set Review Title"]').type("Second attempt review");
    cy.get('textarea[placeholder="What do you wanna let others know?"]').type(
      "Preserved review body text after duplicate rejection.",
    );

    cy.contains("button", "Create Review").click();
    cy.wait("@createReviewDuplicate");

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "You have already reviewed this course. You can only submit one review per course.");
    cy.location("pathname").should("match", /^\/courses\/new-review\/?$/);
    cy.get('input[placeholder="Set Review Title"]').should("have.value", "Second attempt review");
    cy.get('textarea[placeholder="What do you wanna let others know?"]').should(
      "have.value",
      "Preserved review body text after duplicate rejection.",
    );
  });

  it("4-9: enforces 120 character limit for title and max difficulty rating of 10", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 504 },
    }).as("createReview");

    visitNewReviewPage();

    cy.contains("label", "Course Name").find("select").select("11");

    const maxTitle = "T".repeat(120);
    cy.get('input[placeholder="Set Review Title"]')
      .should("have.attr", "maxlength", "120")
      .type(`${maxTitle}EXTRA`, { delay: 0 })
      .should("have.value", maxTitle);

    getRatingCombobox("Difficulty Rating").click();
    cy.get('ul[role="listbox"] li[role="option"]').should("have.length", 10);
    cy.get('ul[role="listbox"]').contains('li[role="option"]', "10").click();

    getRatingCombobox("Workload Rating").click();
    cy.get('ul[role="listbox"] li[role="option"]').should("have.length", 10);
    cy.get('ul[role="listbox"]').contains('li[role="option"]', "10").click();

    cy.get('textarea[placeholder="What do you wanna let others know?"]').type("Tough workload.");
    cy.contains("button", "Create Review").click();

    cy.wait("@createReview").then((interception) => {
      expect(interception.request.body.review_title).to.have.length(120);
      expect(interception.request.body.review_difficulty).to.equal(10);
      expect(interception.request.body.review_workload).to.equal(10);
    });

    cy.location("pathname").should("match", /^\/home\/?$/);
  });

  it("4-10: clears incompatible course on college change and normalizes duplicate/unprefixed tags", () => {
    cy.intercept("POST", "**/rest/v1/reviews*", {
      statusCode: 201,
      body: { id: 505 },
    }).as("createReview");

    visitNewReviewPage();

    // Selecting course 11 auto-selects college 1.
    cy.contains("label", "Course Name").find("select").select("11");
    cy.contains("label", "College").find("select").should("have.value", "1");

    // Switching to college 2 clears incompatible course 11 and disables submit.
    cy.contains("label", "College").find("select").select("2");
    cy.contains("label", "Course Name").find("select").should("have.prop", "value", "");
    cy.contains("button", "Create Review").should("be.disabled");

    // Switch back to all colleges, re-select course 11, and submit messy tags.
    cy.contains("label", "College").find("select").select("");
    cy.contains("label", "Course Name").find("select").select("11");
    cy.get('input[placeholder="Set Review Title"]').type("Tag normalization check");
    cy.get('textarea[placeholder="What do you wanna let others know?"]').type("Checking tag deduplication.");
    cy.get('input[placeholder="#Example_tag, #example_tag_2"]').type("  #SQL, hands-on, , #SQL, hands-on  ");

    cy.contains("button", "Create Review").click();

    cy.wait("@createReview").then((interception) => {
      expect(interception.request.body.review_tags).to.deep.equal(["#SQL", "#hands-on"]);
    });
  });

  it("4-11: shows options load error when courses fail to load and recovers on Retry", () => {
    let shouldFailCourses = true;

    cy.intercept("GET", "**/rest/v1/courses*", (req) => {
      if (shouldFailCourses) {
        req.reply({ statusCode: 500, body: { message: "Courses unavailable" } });
        return;
      }
      req.reply({ statusCode: 200, body: mockCourses });
    }).as("getCoursesRetry");

    cy.visit("/courses/new-review");
    cy.wait("@getUserProfile");

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Unable to load courses and colleges. Please try again.")
      .then(() => {
        shouldFailCourses = false;
      });

    cy.contains("button", "Create Review").should("be.disabled");
    cy.contains("button", "Retry").click();

    cy.wait("@getCoursesRetry");
    cy.contains("label", "Course Name").find("select option").should("have.length.greaterThan", 1);
  });
});
