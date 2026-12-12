const courses = [
  { id: 11, college_id: 1, college_name: "College of Computer Studies", course_name: "Software Engineering", course_code: "CSSWENG" },
  { id: 12, college_id: 1, college_name: "College of Computer Studies", course_name: "Information Management", course_code: "CCINFOM" },
];

describe("Admin course merge validation", () => {
  beforeEach(() => {
    cy.mockSupabaseSession({ user: { app_metadata: { role: "admin" } } });
    cy.intercept("GET", "**/rest/v1/course_catalog*", { statusCode: 200, body: courses }).as("mergeCatalog");
    cy.intercept("GET", "**/rest/v1/course_requests*", { statusCode: 200, body: [] });
    cy.intercept("GET", "**/rest/v1/courses?*", { statusCode: 200, body: courses });
    cy.intercept("POST", "**/rest/v1/rpc/list_admin_accounts*", { statusCode: 200, body: [] });
    cy.intercept("POST", "**/rest/v1/rpc/merge_courses*", () => {
      throw new Error("Merge RPC was sent with fewer than two selected courses");
    }).as("mergeRequest");

    cy.visit("/admin/");
    cy.wait("@mergeCatalog");
    cy.contains("summary", /^Merge Courses$/).parent("details").as("mergeSection");
    cy.get("@mergeSection").find("form").as("mergeForm");
    cy.get("@mergeForm").find("fieldset").should("be.enabled");
    // Open the disclosure through its native activation, independent of runner coordinates.
    cy.get("@mergeSection").then(([section]) => {
      if (!section.hasAttribute("open")) section.querySelector("summary")?.click();
    });
    cy.get("@mergeForm").should("be.visible");
    cy.get("@mergeForm").find('input[name="title"]').type("Merged Course");
    cy.get("@mergeForm").find('input[name="code"]').type("MERGED");
    cy.get("@mergeForm").find('textarea[name="description"]').type("A combined course");
  });

  for (const count of [0, 1]) {
    it(`blocks submission with ${count} selected courses`, () => {
      if (count === 1) cy.get("@mergeForm").find("select").first().select("11");

      cy.get("@mergeForm").find("select").first().should("have.value", count === 1 ? "11" : "");
      cy.get("@mergeForm").find("select").eq(1).should("have.value", "");
      cy.get("@mergeForm").contains('button[type="submit"]', "Merge courses").should("be.disabled");

      // Exercise the submit handler even if native validation is bypassed.
      cy.get("@mergeForm").trigger("submit");
      cy.get("@mergeRequest.all").should("have.length", 0);
    });
  }
});
