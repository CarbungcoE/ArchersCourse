"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isAllowedSignupEmail } from "@/data/signup-email-policy";
import { basePath } from "@/utils/deployment";
import { createClient } from "@/utils/supabase/client";

type SignInResult = "signed-in" | "failed" | "wrong-domain";

async function completeSignIn(): Promise<SignInResult> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const supabase = createClient();
  if (!code || params.has("error") || !supabase) return "failed";

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) return "failed";
  if (!isAllowedSignupEmail(data.user?.email)) {
    await supabase.auth.signOut({ scope: "local" });
    return "wrong-domain";
  }
  return "signed-in";
}

export default function PagesAuthCallback() {
  const exchange = useRef<Promise<SignInResult> | null>(null);
  const [failure, setFailure] = useState<Exclude<SignInResult, "signed-in"> | null>(null);

  useEffect(() => {
    let active = true;
    // A PKCE authorization code can only be exchanged once.
    exchange.current ??= completeSignIn().catch((): SignInResult => "failed");
    void exchange.current.then((result) => {
      if (!active) return;

      if (result === "signed-in") {
        window.location.replace(`${basePath}/home/`);
      } else {
        setFailure(result);
      }
    });

    return () => { active = false; };
  }, []);

  return (
    <main className="login-shell mx-auto py-10">
      <p role="status">
        {failure === "wrong-domain"
          ? "Only @dlsu.edu.ph Google accounts can sign in. Please use your DLSU account."
          : failure
            ? "Sign-in could not be completed. If creating an account, use your @dlsu.edu.ph email and choose that same account with Google."
            : "Completing Google sign-in…"}
      </p>
      {failure && <Link href="/" className="underline">Return to sign in</Link>}
    </main>
  );
}
