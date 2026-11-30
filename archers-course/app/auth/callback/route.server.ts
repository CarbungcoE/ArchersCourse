import { NextResponse } from 'next/server'
import { domainAuthError, isAllowedSignupEmail } from '@/data/signup-email-policy'
import { basePath } from '@/utils/deployment'

// The client you created from the Server-Side Auth instructions
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const signInFailed = () => NextResponse.redirect(`${origin}${basePath}/?auth_error=1`)

  if (searchParams.has('error')) {
    return signInFailed()
  }

  // if "next" is in param, use it as the redirect URL
  let next = searchParams.get('next') ?? '/home'
  if (!next.startsWith('/')) {
    // if "next" is not a relative URL, use the default
    next = '/home'
  }

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && !isAllowedSignupEmail(data.user?.email)) {
      // Accounts created before the signup hook existed can still reach this point.
      await supabase.auth.signOut({ scope: 'local' })
      return NextResponse.redirect(`${origin}${basePath}/?auth_error=${domainAuthError}`)
    }
    if (!error) {
      const forwardedHost = request.headers.get('x-forwarded-host') // original origin before load balancer
      const isLocalEnv = process.env.NODE_ENV === 'development'
      if (isLocalEnv) {
        // we can be sure that there is no load balancer in between, so no need to watch for X-Forwarded-Host
        return NextResponse.redirect(`${origin}${basePath}${next}`)
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${basePath}${next}`)
      } else {
        return NextResponse.redirect(`${origin}${basePath}${next}`)
      }
    }
  }

  return signInFailed()
}
