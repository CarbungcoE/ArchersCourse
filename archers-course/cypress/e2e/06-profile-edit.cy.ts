const collegeCodes = ["BAGCED", "CCS", "TDSOL", "CLA", "COS", "GCOE", "COB", "SOE"];

describe("Profile Page", () => {
  beforeEach(() => {
    cy.mockSupabaseSession({
      profile: { college_id: 1, degree: "BS Computer Science", year_level: 123 },
      colleges: collegeCodes.map((college_name, index) => ({ id: index + 1, college_name })),
    });
    cy.intercept("PATCH", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: { college_id: 2, degree: "BS Software Engineering", year_level: 124 },
    }).as("saveProfile");
    cy.visit("/profile");
    cy.wait("@getUserProfile");
    cy.wait("@getColleges");
  });

  it("only offers allowed profile fields and saves or resets edits", () => {
    cy.contains("button", "Edit Profile").click();
    cy.get("#edit-profile-college-description").should("have.text", "Select what college you are currently enrolled at.");
    cy.get("#edit-profile-course-description").should("have.text", "Provide your full course name that is seen on your flowchart.");
    cy.get("#edit-profile-batch-description").should("have.text", "Provide your batch ID number (ex. 121)");
    cy.get("#edit-profile-college option:not([disabled])").then((options) => {
      expect([...options].map((option) => option.textContent)).to.deep.equal(collegeCodes);
    });
    cy.get("input[type=file]").should("not.exist");
    cy.get('form[aria-label="Edit profile"] button').should("have.length", 2);
    cy.contains('form[aria-label="Edit profile"] button', "Save Changes").scrollIntoView().should("be.visible");
    cy.contains('form[aria-label="Edit profile"] button', "Reset").scrollIntoView().should("be.visible");

    cy.get("#edit-profile-college").should("have.value", "1").select("SOE").should("have.value", "8");
    cy.get("#edit-profile-college").select("CCS");
    cy.get("#edit-profile-course").clear().type("BS Software Engineering");
    cy.get("#edit-profile-batch").clear().type("124");
    cy.contains('form[aria-label="Edit profile"] button', "Reset").click();
    cy.get("#edit-profile-college").should("have.value", "1");
    cy.get("#edit-profile-course").should("have.value", "BS Computer Science");
    cy.get("#edit-profile-batch").should("have.value", "123");
    cy.get("@saveProfile.all").should("have.length", 0);

    cy.get("#edit-profile-college").select("CCS");
    cy.get("#edit-profile-course").clear().type("BS Software Engineering");
    cy.get("#edit-profile-batch").clear().type("124");
    cy.contains('form[aria-label="Edit profile"] button', "Save Changes").click();
    cy.wait("@saveProfile").then(({ request }) => {
      expect(request.body).to.deep.equal({
        college_id: 2,
        degree: "BS Software Engineering",
        year_level: 124,
      });
    });
    cy.contains("Profile changes saved.").should("be.visible");
    cy.contains("BS Software Engineering").should("be.visible");
    cy.contains("ID 124").should("be.visible");
  });

  it("requires a three-digit integer batch ID", () => {
    cy.contains("button", "Edit Profile").click();
    cy.get("#edit-profile-batch").clear().type("12");
    cy.contains('form[aria-label="Edit profile"] button', "Save Changes").click();
    cy.get("#edit-profile-batch").should(($input) => {
      expect(($input[0] as HTMLInputElement).validity.patternMismatch).to.equal(true);
    });
    cy.get("@saveProfile.all").should("have.length", 0);
  });
});
