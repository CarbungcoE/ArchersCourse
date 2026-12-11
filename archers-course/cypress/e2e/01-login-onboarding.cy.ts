function getFieldByLabel(labelText: string) {
  return cy
    .get("dialog[open]")
    .contains("label", labelText)
    .invoke("attr", "for")
    .then((id) => {
      expect(typeof id === "string" && id.length > 0, `label "${labelText}" should have a "for" attribute`).to.equal(true);
      return cy.get(`#${id}`);
    });
}

describe("Login & Onboarding Modal", () => {
  const sampleReview = {
    id: 101,
    author_name: "Maria Santos",
    author_avatar_url: null,
    author_id: "22222222-2222-4222-8222-222222222222",
    student_id: "ID 122",
    course_id: 11,
    course_name: "CSSWENG",
    course_type: "Major",
    review_title: "Great software engineering course",
    review_body: "Learned agile teamwork and testing practices.",
    review_date: "2026-11-20",
    review_tags: ["#Teamwork", "#Testing"],
    review_difficulty: 6,
    review_upvotes: 4,
    is_demo: false,
  };

  beforeEach(() => {
    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [],
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [],
    }).as("getVoteStates");
  });

  it("1-1: displays the Complete your profile modal when user_profiles has college_id: null", () => {
    cy.mockSupabaseSession({
      profile: { college_id: null, degree: null, year_level: null },
    });

    cy.visit("/home");
    cy.wait("@getUserProfile");
    cy.wait("@getColleges");

    cy.get("dialog[open]").should("be.visible").within(() => {
      cy.contains("h2", /complete your profile/i).should("be.visible");
      cy.contains("label", "College").should("be.visible");
      cy.contains("label", "Course").should("be.visible");
      cy.contains("label", "Batch ID Number").should("be.visible");
      cy.contains("button", /save and continue/i).should("be.visible");
      cy.contains("button", /sign out/i).should("be.visible");
    });
  });

  it("1-2: loads the home feed without the onboarding modal when user_profiles is complete", () => {
    cy.intercept("GET", "**/rest/v1/review_catalog*", {
      statusCode: 200,
      body: [sampleReview],
    }).as("getReviews");
    cy.intercept("POST", "**/rest/v1/rpc/get_review_vote_states*", {
      statusCode: 200,
      body: [{ review_id: 101, upvotes: 4, voted: false, can_vote: true }],
    }).as("getVoteStates");

    cy.mockSupabaseSession({
      profile: { college_id: 1, degree: "BS Computer Science", year_level: 123 },
    });

    cy.visit("/home");
    cy.wait("@getUserProfile");
    cy.wait("@getReviews");

    cy.location("pathname").should("match", /^\/home\/?$/);
    cy.get("dialog[open]").should("not.exist");
    cy.contains(sampleReview.review_title).should("be.visible");
  });

  it("1-3: signs out from the onboarding modal and redirects to /", () => {
    cy.mockSupabaseSession({
      profile: { college_id: null, degree: null, year_level: null },
    });
    cy.intercept("POST", "**/auth/v1/logout*", {
      statusCode: 204,
      body: {},
    }).as("logout");

    cy.visit("/home");
    cy.wait("@getUserProfile");

    cy.get("dialog[open]")
      .should("be.visible")
      .contains("button", /sign out/i)
      .click();

    cy.wait("@logout");
    cy.location("pathname").should("eq", "/");
    cy.contains("Welcome to ArchersCourse").should("be.visible");
    cy.contains("button", /continue with google/i).should("be.visible");
  });

  it("1-4: blocks submission and shows validation error without updating user_profiles when fields are missing", () => {
    cy.mockSupabaseSession({
      profile: { college_id: null, degree: null, year_level: null },
    });
    cy.intercept("PATCH", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: {},
    }).as("saveProfilePatch");
    cy.intercept("POST", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: {},
    }).as("saveProfilePost");

    cy.visit("/home");
    cy.wait("@getUserProfile");
    cy.wait("@getColleges");

    // Empty required fields trigger native HTML5 required validation and block submit.
    cy.get("dialog[open]")
      .should("be.visible")
      .contains("button", /save and continue/i)
      .click();

    getFieldByLabel("College").should(($el) => {
      const select = $el[0] as HTMLSelectElement;
      expect(select.validity.valueMissing).to.equal(true);
    });
    getFieldByLabel("Course").should(($el) => {
      const input = $el[0] as HTMLInputElement;
      expect(input.validity.valueMissing).to.equal(true);
    });
    getFieldByLabel("Batch ID Number").should(($el) => {
      const input = $el[0] as HTMLInputElement;
      expect(input.validity.valueMissing).to.equal(true);
    });

    // Blank whitespace degree passes native required check and triggers client-side alert error.
    getFieldByLabel("College").select("CCS");
    getFieldByLabel("Course").clear().type("   ");
    getFieldByLabel("Batch ID Number").clear().type("123");

    cy.get("dialog[open]")
      .contains("button", /save and continue/i)
      .click();

    cy.get('dialog[open] [role="alert"]')
      .should("be.visible")
      .and("contain.text", "Enter your degree using 50 characters or fewer.");

    cy.get("@saveProfilePatch.all").should("have.length", 0);
    cy.get("@saveProfilePost.all").should("have.length", 0);
  });

  it("1-5: shows an invalid field error message without updating user_profiles when ID number is invalid", () => {
    cy.mockSupabaseSession({
      profile: { college_id: null, degree: null, year_level: null },
    });
    cy.intercept("PATCH", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: {},
    }).as("saveProfilePatch");
    cy.intercept("POST", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: {},
    }).as("saveProfilePost");

    cy.visit("/home");
    cy.wait("@getUserProfile");
    cy.wait("@getColleges");

    getFieldByLabel("College").select("CCS");
    getFieldByLabel("Course").clear().type("BS Computer Science");
    // Three zeroes satisfy the input pattern but are not a three-digit integer value.
    getFieldByLabel("Batch ID Number").clear().type("000");

    cy.get("dialog[open]")
      .contains("button", /save and continue/i)
      .click();

    cy.get('dialog[open] [role="alert"]')
      .should("be.visible")
      .and("contain.text", "Enter a three-digit batch ID number, for example 123 or 124.");

    cy.get("@saveProfilePatch.all").should("have.length", 0);
    cy.get("@saveProfilePost.all").should("have.length", 0);
  });

  it("1-6: saves valid onboarding profile, closes modal, and updates sidebar subtitle", () => {
    cy.mockSupabaseSession({
      profile: { college_id: null, degree: null, year_level: null },
    });
    cy.intercept("PATCH", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: { college_id: 1, degree: "BS Computer Science", year_level: 123 },
    }).as("saveProfile");

    cy.visit("/home");
    cy.wait("@getUserProfile");
    cy.wait("@getColleges");

    getFieldByLabel("College").select("CCS");
    getFieldByLabel("Course").clear().type("  BS Computer Science  ");
    getFieldByLabel("Batch ID Number").clear().type("123");

    cy.get("dialog[open]")
      .contains("button", /save and continue/i)
      .click();

    cy.wait("@saveProfile").then((interception) => {
      expect(interception.request.body).to.deep.equal({
        college_id: 1,
        degree: "BS Computer Science",
        year_level: 123,
      });
    });

    cy.get("dialog[open]").should("not.exist");
    cy.contains("ID 123 · BS Computer Science").should("be.visible");
  });

  it("1-7: rejects non-@dlsu.edu.ph sessions on / and displays the DLSU domain error", () => {
    cy.mockSupabaseSession({
      user: {
        email: "student@gmail.com",
        user_metadata: {
          full_name: "External User",
          name: "External User",
          email: "student@gmail.com",
        },
      },
    });

    cy.visit("/");

    cy.location("pathname").should("eq", "/");
    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Only @dlsu.edu.ph Google accounts can sign in. Please use your DLSU account.");
  });

  it("1-8: accepts uppercase @DLSU.EDU.PH session on / and redirects to /home/", () => {
    cy.mockSupabaseSession({
      user: {
        email: "STUDENT@DLSU.EDU.PH",
        user_metadata: {
          full_name: "Upper Case Archer",
          name: "Upper Case Archer",
          email: "STUDENT@DLSU.EDU.PH",
        },
      },
      profile: { college_id: 1, degree: "BS Computer Science", year_level: 124 },
    });

    cy.visit("/");

    cy.location("pathname").should("match", /^\/home\/?$/);
    cy.get("dialog[open]").should("not.exist");
  });

  it("1-9: enforces course maxLength=50 and three-digit batch ID constraints", () => {
    cy.mockSupabaseSession({
      profile: { college_id: null, degree: null, year_level: null },
    });
    cy.intercept("PATCH", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: {},
    }).as("saveProfilePatch");

    cy.visit("/home");
    cy.wait("@getUserProfile");
    cy.wait("@getColleges");

    const maxDegree = "B".repeat(50);
    getFieldByLabel("College").select("CCS");
    getFieldByLabel("Course")
      .should("have.attr", "maxlength", "50")
      .clear()
      .type(`${maxDegree}EXTRA`, { delay: 0 })
      .should("have.value", maxDegree);

    getFieldByLabel("Batch ID Number")
      .should("have.attr", "maxlength", "3")
      .clear()
      .type("1234")
      .should("have.value", "123");

    // Non-numeric and 2-digit batch IDs fail HTML5 pattern="[0-9]{3}".
    getFieldByLabel("Batch ID Number").clear().type("1xx");
    cy.get("dialog[open]")
      .contains("button", /save and continue/i)
      .click();
    getFieldByLabel("Batch ID Number").should(($el) => {
      const input = $el[0] as HTMLInputElement;
      expect(input.validity.patternMismatch).to.equal(true);
    });

    getFieldByLabel("Batch ID Number").clear().type("12");
    cy.get("dialog[open]")
      .contains("button", /save and continue/i)
      .click();
    getFieldByLabel("Batch ID Number").should(($el) => {
      const input = $el[0] as HTMLInputElement;
      expect(input.validity.patternMismatch).to.equal(true);
    });

    // "099" passes HTML5 pattern="[0-9]{3}" and triggers client-side validation error (< 100).
    getFieldByLabel("Batch ID Number").clear().type("099");
    cy.get("dialog[open]")
      .contains("button", /save and continue/i)
      .click();
    cy.get('dialog[open] [role="alert"]')
      .should("be.visible")
      .and("contain.text", "Enter a three-digit batch ID number, for example 123 or 124.");

    cy.get("@saveProfilePatch.all").should("have.length", 0);
  });

  it("1-10: keeps onboarding modal open and shows error when saving profile fails on server", () => {
    cy.mockSupabaseSession({
      profile: { college_id: null, degree: null, year_level: null },
    });
    cy.intercept("PATCH", "**/rest/v1/user_profiles*", {
      statusCode: 500,
      body: { message: "Database unavailable" },
    }).as("saveProfileError");

    cy.visit("/home");
    cy.wait("@getUserProfile");
    cy.wait("@getColleges");

    getFieldByLabel("College").select("CCS");
    getFieldByLabel("Course").clear().type("BS Computer Science");
    getFieldByLabel("Batch ID Number").clear().type("123");

    cy.get("dialog[open]")
      .contains("button", /save and continue/i)
      .click();

    cy.wait("@saveProfileError");
    cy.get("dialog[open]").should("be.visible");
    cy.get('dialog[open] [role="alert"]')
      .should("be.visible")
      .and("contain.text", "Unable to save your profile. Please try again.");
  });
});

