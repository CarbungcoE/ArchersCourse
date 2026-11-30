"use client";

import { useEffect } from "react";
import { domainAuthError, isAllowedSignupEmail } from "@/data/signup-email-policy";
import { basePath } from "@/utils/deployment";
import { createClient } from "@/utils/supabase/client";

export default function PagesSessionRedirect({ requireSession }: { requireSession: boolean }) {
  useEffect(() => {
    let active = true;

    async function checkSession() {
      const supabase = createClient();
      const result = await supabase?.auth.getClaims();
      const claims = result?.data?.claims;

      if (claims && !isAllowedSignupEmail(claims.email)) {
        // Sessions for non-DLSU accounts are ended rather than honoured.
        await supabase?.auth.signOut({ scope: "local" });
        if (active) window.location.replace(`${basePath}/?auth_error=${domainAuthError}`);
        return;
      }

      const signedIn = Boolean(claims);
      if (active && signedIn !== requireSession) {
        window.location.replace(`${basePath}${requireSession ? "/" : "/home/"}`);
      }
    }

    void checkSession();
    return () => { active = false; };
  }, [requireSession]);

  return null;
}
