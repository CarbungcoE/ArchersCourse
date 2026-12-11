import { DEFAULT_MOCK_USER } from "../support/commands";

function visitAddCoursePage() {
  cy.visit("/courses/add-course");
  // HomeFeed remounts its children once profileUserId resolves and ProfileCompletion loads user_profiles.
  cy.wait("@getUserProfile");
  cy.contains("label", "College").find("select option").should("have.length.greaterThan", 1);
}

function fillValidCourseRequest({
  omitCode = false,
  omitName = false,
  omitCollege = false,
  omitInfo = false,
  proofValue = "https://drive.google.com/file/d/example-flowchart",
}: {
  omitCode?: boolean;
  omitName?: boolean;
  omitCollege?: boolean;
  omitInfo?: boolean;
  proofValue?: string | null;
} = {}) {
  if (!omitCode) {
    cy.contains("label", "Course Code").find("input").type("csnetwk");
  }
  if (!omitName) {
    cy.contains("label", "Course Name").find("input").type("Computer Networks");
  }
  if (!omitCollege) {
    cy.contains("label", "College").find("select").select("College of Computer Studies");
  }
  if (!omitInfo) {
    cy.contains("label", "Course Information")
      .find("textarea")
      .type("Covers TCP/IP, routing protocols, and network security.");
  }
  if (proofValue !== null) {
    cy.contains("label", "Proof of Course Existence").find("input").type(proofValue);
  }
}

describe("Add Course Page", () => {
  beforeEach(() => {
    cy.mockSupabaseSession();

    cy.intercept("GET", "**/rest/v1/course_requests*", {
      statusCode: 200,
      body: [],
    }).as("getMyCourseRequests");

    cy.intercept("GET", "**/rest/v1/course_catalog*", {
      statusCode: 200,
      body: [],
    }).as("getCourseCatalog");

    cy.intercept("POST", "**/rest/v1/course_requests*", {
      statusCode: 201,
      body: {
        id: 99,
        course_code: "CSNETWK",
        course_name: "Computer Networks",
        college_id: 1,
        course_info: "Covers TCP/IP, routing protocols, and network security.",
        request_proof: "https://drive.google.com/file/d/example-flowchart",
        request_date: "2026-12-11",
        approval_status: "Pending",
        colleges: { college_name: "College of Computer Studies" },
      },
    }).as("createCourseRequest");
  });

  it("5-1: submits a valid course request and displays success notice and pending entry", () => {
    visitAddCoursePage();
    cy.wait("@getMyCourseRequests");

    fillValidCourseRequest();

    cy.contains("button", "Submit Request").click();

    cy.wait("@createCourseRequest").then((interception) => {
      expect(interception.request.body).to.deep.equal({
        user_id: DEFAULT_MOCK_USER.id,
        course_code: "CSNETWK",
        course_name: "Computer Networks",
        college_id: 1,
        course_info: "Covers TCP/IP, routing protocols, and network security.",
        request_proof: "https://drive.google.com/file/d/example-flowchart",
      });
    });

    cy.get('[role="status"]')
      .should("be.visible")
      .and("contain.text", "Request submitted. An admin will review it before the course is added.");

    cy.contains("h2", "Your Requests").scrollIntoView().should("be.visible");
    cy.contains("CSNETWK · Computer Networks").scrollIntoView().should("be.visible");
    cy.contains("Pending").scrollIntoView().should("be.visible");
  });

  it("5-2: lets the owner update the description of a pending request", () => {
    const request = {
      id: 21,
      course_code: "CSNETWK",
      course_name: "Computer Networks",
      college_id: 1,
      course_info: "Original description",
      request_proof: "https://drive.google.com/file/d/network-outline",
      request_date: "2026-12-11",
      approval_status: "Pending",
      colleges: { college_name: "College of Computer Studies" },
    };
    cy.intercept("GET", "**/rest/v1/course_requests*", { statusCode: 200, body: [request] }).as("getPendingRequest");
    cy.intercept("PATCH", "**/rest/v1/course_requests*", {
      statusCode: 200,
      body: [{ ...request, course_info: "Updated description with corrected topics." }],
    }).as("updateCourseRequest");

    visitAddCoursePage();
    cy.wait("@getPendingRequest");
    cy.get('[aria-label="Edit CSNETWK request"]').click();
    cy.contains("label", "Course Information").find("textarea")
      .clear().type("Updated description with corrected topics.");
    cy.contains("button", "Save Changes").click();

    cy.wait("@updateCourseRequest").then((interception) => {
      expect(interception.request.body).to.deep.equal({
        course_code: "CSNETWK",
        course_name: "Computer Networks",
        college_id: 1,
        course_info: "Updated description with corrected topics.",
        request_proof: "https://drive.google.com/file/d/network-outline",
      });
    });
    cy.contains("Request updated. An admin will review the changes before the course is added.").should("be.visible");
  });

  it("5-3: redirects to /courses without submitting when Cancel is clicked", () => {
    visitAddCoursePage();

    fillValidCourseRequest();
    cy.contains("a", "Cancel").click();

    cy.location("pathname").should("match", /^\/courses\/?$/);
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-4: blocks submission when Course Code is empty", () => {
    visitAddCoursePage();

    fillValidCourseRequest({ omitCode: true });
    cy.contains("button", "Submit Request").click();

    cy.contains("label", "Course Code")
      .find("input")
      .should(($el) => {
        const input = $el[0] as HTMLInputElement;
        expect(input.validity.valueMissing).to.equal(true);
      });
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-5: blocks submission when Course Name is empty", () => {
    visitAddCoursePage();

    fillValidCourseRequest({ omitName: true });
    cy.contains("button", "Submit Request").click();

    cy.contains("label", "Course Name")
      .find("input")
      .should(($el) => {
        const input = $el[0] as HTMLInputElement;
        expect(input.validity.valueMissing).to.equal(true);
      });
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-6: blocks submission when Course Information is empty", () => {
    visitAddCoursePage();

    fillValidCourseRequest({ omitInfo: true });
    cy.contains("button", "Submit Request").click();

    cy.contains("label", "Course Information")
      .find("textarea")
      .should(($el) => {
        const textarea = $el[0] as HTMLTextAreaElement;
        expect(textarea.validity.valueMissing).to.equal(true);
      });
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-7: blocks submission when College is not selected", () => {
    visitAddCoursePage();

    fillValidCourseRequest({ omitCollege: true });
    cy.contains("button", "Submit Request").click();

    cy.contains("label", "College")
      .find("select")
      .should(($el) => {
        const select = $el[0] as HTMLSelectElement;
        expect(select.validity.valueMissing).to.equal(true);
      });
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-8: blocks submission when Proof of Course Existence URL is empty", () => {
    visitAddCoursePage();

    fillValidCourseRequest({ proofValue: null });
    cy.contains("button", "Submit Request").click();

    cy.contains("label", "Proof of Course Existence")
      .find("input")
      .should(($el) => {
        const input = $el[0] as HTMLInputElement;
        expect(input.validity.valueMissing).to.equal(true);
      });
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-9: blocks submission when Proof of Course Existence is an invalid URL", () => {
    visitAddCoursePage();

    fillValidCourseRequest({ proofValue: "not-a-url" });
    cy.contains("button", "Submit Request").click();

    cy.contains("label", "Proof of Course Existence")
      .find("input")
      .should(($el) => {
        const input = $el[0] as HTMLInputElement;
        expect(input.validity.typeMismatch).to.equal(true);
      });
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-10: rejects non-http(s) URL schemes via pattern mismatch", () => {
    visitAddCoursePage();

    fillValidCourseRequest({ proofValue: "ftp://files.example.com/flowchart.pdf" });
    cy.contains("button", "Submit Request").click();

    cy.contains("label", "Proof of Course Existence")
      .find("input")
      .should(($el) => {
        const input = $el[0] as HTMLInputElement;
        expect(input.validity.patternMismatch).to.equal(true);
      });
    cy.get("@createCourseRequest.all").should("have.length", 0);
  });

  it("5-11: enforces max length on course code, name, information, and proof URL", () => {
    visitAddCoursePage();

    const maxCode = "C".repeat(20);
    cy.contains("label", "Course Code")
      .find("input")
      .should("have.attr", "maxlength", "20")
      .type(`${maxCode}EXTRA`, { delay: 0 })
      .should("have.value", maxCode);

    const maxName = "N".repeat(50);
    cy.contains("label", "Course Name")
      .find("input")
      .should("have.attr", "maxlength", "50")
      .type(`${maxName}EXTRA`, { delay: 0 })
      .should("have.value", maxName);

    const maxInfo = "I".repeat(250);
    cy.contains("label", "Course Information")
      .find("textarea")
      .should("have.attr", "maxlength", "250")
      .type(`${maxInfo}EXTRA`, { delay: 0 })
      .should("have.value", maxInfo);

    const maxProof = `https://example.com/${"a".repeat(235)}`;
    cy.contains("label", "Proof of Course Existence")
      .find("input")
      .should("have.attr", "maxlength", "255")
      .type(`${maxProof}EXTRA`, { delay: 0 })
      .should("have.value", maxProof);
  });

  it("5-12: renders existing Approved/Denied requests and trims/uppercases submitted fields", () => {
    cy.intercept("GET", "**/rest/v1/course_requests*", {
      statusCode: 200,
      body: [
        {
          id: 10,
          course_code: "CCPROG1",
          course_name: "Logic Formulation and Introductory Programming",
          college_id: 1,
          course_info: "Introductory programming",
          request_proof: "https://drive.google.com/file/d/ccprog1",
          request_date: "2026-11-15",
          approval_status: "Approved",
          colleges: { college_name: "College of Computer Studies" },
        },
        {
          id: 11,
          course_code: "GEARTAP",
          course_name: "Art Appreciation",
          college_id: 1,
          course_info: "General education art course",
          request_proof: "https://drive.google.com/file/d/geartap",
          request_date: "2026-11-18",
          approval_status: "Denied",
          colleges: { college_name: "College of Computer Studies" },
        },
      ],
    }).as("getExistingRequests");

    cy.intercept("POST", "**/rest/v1/course_requests*", {
      statusCode: 201,
      body: {
        id: 100,
        course_code: "ST-MATH",
        course_name: "Statistics",
        college_id: 1,
        course_info: "Core course",
        request_proof: "https://drive.google.com/x",
        request_date: "2026-12-11",
        approval_status: "Pending",
        colleges: { college_name: "College of Computer Studies" },
      },
    }).as("createTrimmedRequest");

    visitAddCoursePage();
    cy.wait("@getExistingRequests");

    cy.contains("CCPROG1 · Logic Formulation and Introductory Programming").scrollIntoView().should("be.visible");
    cy.contains("Added to the course catalog").scrollIntoView().should("be.visible");
    cy.contains("GEARTAP · Art Appreciation").scrollIntoView().should("be.visible");
    cy.contains("Not added to the catalog").scrollIntoView().should("be.visible");

    cy.contains("label", "Course Code").find("input").type("  st-math  ");
    cy.contains("label", "Course Name").find("input").type("  Statistics  ");
    cy.contains("label", "College").find("select").select("College of Computer Studies");
    cy.contains("label", "Course Information").find("textarea").type("  Core course  ");
    cy.contains("label", "Proof of Course Existence").find("input").type("https://drive.google.com/x");

    cy.contains("button", "Submit Request").click();

    cy.wait("@createTrimmedRequest").then((interception) => {
      expect(interception.request.body).to.deep.equal({
        user_id: DEFAULT_MOCK_USER.id,
        course_code: "ST-MATH",
        course_name: "Statistics",
        college_id: 1,
        course_info: "Core course",
        request_proof: "https://drive.google.com/x",
      });
    });

    cy.contains("label", "Course Code").find("input").should("have.value", "");
    cy.contains("ST-MATH · Statistics").scrollIntoView().should("be.visible");
    cy.contains("Waiting for an admin to review").scrollIntoView().should("be.visible");
  });

  it("5-13: shows alert error and preserves form inputs when server rejects request", () => {
    cy.intercept("POST", "**/rest/v1/course_requests*", {
      statusCode: 500,
      body: { message: "Insert failed" },
    }).as("createCourseRequestError");

    visitAddCoursePage();

    fillValidCourseRequest();
    cy.contains("button", "Submit Request").click();

    cy.wait("@createCourseRequestError");

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Unable to submit the request. Please check the details and try again.");
    cy.contains("label", "Course Code").find("input").should("have.value", "csnetwk");
  });
});
