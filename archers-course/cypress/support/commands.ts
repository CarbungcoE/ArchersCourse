/// <reference types="cypress" />

export type MockUser = {
  id: string;
  aud: string;
  role: string;
  email: string;
  email_confirmed_at: string;
  phone: string;
  confirmed_at: string;
  last_sign_in_at: string;
  app_metadata: Record<string, unknown>;
  user_metadata: Record<string, unknown>;
  identities: unknown[];
  created_at: string;
  updated_at: string;
  is_anonymous: boolean;
};

export type MockProfile = {
  college_id: number | null;
  degree: string | null;
  year_level: number | null;
};

export type MockCollege = {
  id: number;
  college_name: string;
};

export type MockSessionOptions = {
  user?: Partial<MockUser>;
  profile?: MockProfile | null;
  colleges?: MockCollege[];
};

export const MOCK_STORAGE_KEY = "sb-mock-auth-token";

export const DEFAULT_MOCK_USER: MockUser = {
  id: "11111111-1111-4111-8111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "juan_delacruz@dlsu.edu.ph",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  phone: "",
  confirmed_at: "2026-01-01T00:00:00Z",
  last_sign_in_at: "2026-12-01T00:00:00Z",
  app_metadata: {
    provider: "google",
    providers: ["google"],
  },
  user_metadata: {
    full_name: "Juan Dela Cruz",
    name: "Juan Dela Cruz",
    email: "juan_delacruz@dlsu.edu.ph",
  },
  identities: [],
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  is_anonymous: false,
};

export const DEFAULT_MOCK_PROFILE: MockProfile = {
  college_id: 1,
  degree: "BS Computer Science",
  year_level: 123,
};

export const DEFAULT_MOCK_COLLEGES: MockCollege[] = [
  { id: 1, college_name: "College of Computer Studies" },
  { id: 2, college_name: "Gokongwei College of Engineering" },
  { id: 3, college_name: "Br. Andrew Gonzalez FSC College of Education" },
  { id: 4, college_name: "Tanada-Diokno School of Law" },
  { id: 5, college_name: "College of Liberal Arts" },
  { id: 6, college_name: "College of Science" },
  { id: 7, college_name: "Ramon V. del Rosario College of Business" },
  { id: 8, college_name: "School of Economics" },
];

export function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function createMockJwt(user: MockUser, expiresAt: number): string {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = toBase64Url(
    JSON.stringify({
      aud: "authenticated",
      exp: expiresAt,
      iat: expiresAt - 3600,
      sub: user.id,
      email: user.email,
      role: "authenticated",
      app_metadata: user.app_metadata,
      user_metadata: user.user_metadata,
    }),
  );
  return `${header}.${payload}.mock-signature`;
}

Cypress.Commands.add("mockSupabaseSession", (options: MockSessionOptions = {}) => {
  const user: MockUser = {
    ...DEFAULT_MOCK_USER,
    ...options.user,
    app_metadata: {
      ...DEFAULT_MOCK_USER.app_metadata,
      ...(options.user?.app_metadata ?? {}),
    },
    user_metadata: {
      ...DEFAULT_MOCK_USER.user_metadata,
      ...(options.user?.user_metadata ?? {}),
    },
  };

  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const accessToken = createMockJwt(user, expiresAt);
  const session = {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    refresh_token: "mock-refresh-token",
    user,
  };

  const encodedSession = `base64-${toBase64Url(JSON.stringify(session))}`;
  cy.setCookie(MOCK_STORAGE_KEY, encodedSession, { path: "/" });

  cy.intercept("GET", "**/auth/v1/user*", {
    statusCode: 200,
    body: user,
  }).as("authUser");

  cy.intercept("POST", "**/auth/v1/token*", {
    statusCode: 200,
    body: session,
  }).as("authToken");

  if (options.profile !== null) {
    cy.intercept("GET", "**/rest/v1/user_profiles*", {
      statusCode: 200,
      body: options.profile ?? DEFAULT_MOCK_PROFILE,
    }).as("getUserProfile");
  }

  cy.intercept("GET", "**/rest/v1/colleges*", {
    statusCode: 200,
    body: options.colleges ?? DEFAULT_MOCK_COLLEGES,
  }).as("getColleges");
});

Cypress.Commands.add("clearSupabaseSession", () => {
  cy.clearCookies();
  cy.clearLocalStorage();
  cy.intercept("GET", "**/auth/v1/user*", {
    statusCode: 401,
    body: { message: "Invalid JWT" },
  }).as("authUserUnauthorized");
});

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Cypress {
    interface Chainable {
      mockSupabaseSession(options?: MockSessionOptions): Chainable<void>;
      clearSupabaseSession(): Chainable<void>;
    }
  }
}

export {};
