"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { basePath, isPagesBuild } from "@/utils/deployment";
import { isAllowedSignupEmail } from "@/data/signup-email-policy";
import Image from "next/image";

export default function SignInCard() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [signInError, setSignInError] = useState("");
  const callbackError = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("auth_error")) {
      if (callbackError.current) {
        callbackError.current.hidden = false;
        callbackError.current.textContent =
          "Sign-in could not be completed. If creating an account, use an allowed email and choose that same account with Google.";
      }
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  async function handleGoogleSignIn() {
    if (!isAllowedSignupEmail(email)) {
      setEmailError("Use your @dlsu.edu.ph email or the approved test email.");
      return;
    }

    setEmailError("");
    setSignInError("");
    const supabase = createClient();
    if (!supabase) {
      setSignInError("Google sign-in is unavailable because Supabase hasn’t been configured for this deployment.");
      return;
    }

    const callbackPath = isPagesBuild ? "/auth/callback/" : "/auth/callback";

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}${basePath}${callbackPath}`,
        queryParams: {
          prompt: "select_account",
          login_hint: email.trim(),
        },
      },
    });

    if (error) {
      console.error("Google sign-in failed:", error.message);
      setSignInError("Unable to start Google sign-in. Please try again.");
    }
  }

  return (
    <section aria-labelledby="sign-in-heading" className="sign-in-card w-full rounded-[1.25rem] border border-border bg-white px-6 pt-12 pb-14 text-center">
      <Image src={`${basePath}/login/sign-in-book.svg`} width={72} height={72} alt="" className="mx-auto" />
      <h2 id="sign-in-heading" className="mt-4 text-[clamp(1.5rem,2.5vw,2.25rem)] leading-[1.21] font-semibold tracking-[-0.025em]">
        Welcome to ArchersCourse
      </h2>
      <p className="mt-[1.125rem] text-base leading-[1.21] text-muted">
        Use your DLSU Google account. The approved test account can also sign in.
      </p>
      <label htmlFor="signup-email" className="mt-8 block text-left text-sm font-medium">
        Email address
      </label>
      <input id="signup-email" type="email" autoComplete="email" required value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setEmailError("");
        }}
        aria-invalid={Boolean(emailError)}
        aria-describedby="signup-email-help signup-email-error"
        placeholder="name@dlsu.edu.ph"
        className="mt-2 min-h-11 w-full rounded-[0.625rem] border border-border px-3 text-left text-base outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
      <p id="signup-email-help" className="mt-2 text-left text-xs leading-relaxed text-muted">
        Only @dlsu.edu.ph addresses are allowed, except earlcarbungco@gmail.com for testing.
      </p>
      {emailError && <p id="signup-email-error" role="alert" className="mt-2 text-left text-sm text-red-700">{emailError}</p>}
      {signInError && <p role="alert" className="mt-2 text-left text-sm text-red-700">{signInError}</p>}
      <p ref={callbackError} role="alert" hidden className="mt-2 text-left text-sm text-red-700" />
      <button type="button" onClick={handleGoogleSignIn} className="sign-in-button mt-8 flex min-h-[3.625rem] w-full cursor-pointer items-center justify-center gap-3 rounded-[0.625rem] bg-foreground px-4 py-3 text-base leading-tight font-semibold text-background transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent active:bg-zinc-700">
        <Image src={`${basePath}/login/google.png`} width={20} height={20} alt="" />
        Continue with Google
      </button>
      <Image src={`${basePath}/login/divider.svg`} width={479} height={1} alt="" className="sign-in-divider mt-[3.5rem] h-px w-full" />
      <p className="sign-in-note mt-[3.0625rem] text-sm leading-[1.21] text-muted">
        Supabase must have the Before User Created email hook enabled to enforce this rule server-side.
      </p>
    </section>
  );
}
