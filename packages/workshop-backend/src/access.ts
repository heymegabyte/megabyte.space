import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

/** Cloudflare Access settings required to verify an assertion. */
export type CfAccessEnv = Readonly<{
  CF_ACCESS_AUD?: string;
  CF_ACCESS_ISS?: string;
}>;

type AccessTokenVerifier = (token: string, env: CfAccessEnv) => Promise<JWTPayload>;

const remoteJwkSets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

async function verifyToken(token: string, env: CfAccessEnv): Promise<JWTPayload> {
  if (!env.CF_ACCESS_AUD || !env.CF_ACCESS_ISS) {
    throw new Error("Cloudflare Access issuer and audience must both be configured.");
  }
  let jwks = remoteJwkSets.get(env.CF_ACCESS_ISS);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${env.CF_ACCESS_ISS}/cdn-cgi/access/certs`));
    remoteJwkSets.set(env.CF_ACCESS_ISS, jwks);
  }
  return (await jwtVerify(token, jwks, {
    issuer: env.CF_ACCESS_ISS,
    audience: env.CF_ACCESS_AUD,
  })).payload;
}

/** Returns verified Cloudflare Access claims, or null when the assertion cannot be trusted. */
export async function verifyCfAccessJwt(
    request: Request,
    env: CfAccessEnv,
    verifier: AccessTokenVerifier = verifyToken): Promise<JWTPayload | null> {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return null;
  try {
    return await verifier(token, env);
  } catch {
    return null;
  }
}

/** Returns a privacy-preserving limiter key derived only from verified Access claims. */
export async function accessRateLimitKey(payload: JWTPayload): Promise<string | null> {
  if (payload.sub) return `access-sub:${payload.sub}`;
  if (typeof payload.email !== "string" || payload.email.length === 0) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload.email));
  return `access-email:${new Uint8Array(digest).toHex()}`;
}

/**
 * BA-3 (Better Auth dual-accept): validate a Better Auth session by asking the auth rail
 * (megabyte.space/api/auth) who the request's cookie belongs to, and return the verified
 * email — or null. A public subrequest (no service binding). This is the auth path that
 * replaces the Cloudflare Access JWT once the OS is reachable without the Access edge gate.
 * Keyed to the SAME email identity as Access, so a user's workspace is identical either way.
 */
export async function verifyBetterAuthSession(
  request: Request,
  authBaseUrl = "https://megabyte.space",
): Promise<string | null> {
  const cookie = request.headers.get("cookie");
  if (!cookie || !cookie.includes("better-auth.session_token")) return null;
  try {
    const res = await fetch(`${authBaseUrl}/api/auth/get-session`, {
      headers: { cookie, accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: { email?: string; emailVerified?: boolean } } | null;
    const email = data?.user?.email;
    // Defense-in-depth behind BA_ALLOWED_EMAILS: a Better Auth session authorizes the OS only when the
    // account's email is VERIFIED, so an unverified self-service signup can never authorize even if its
    // address were somehow added to the allowlist. (security review fire-56, CWE-345.)
    if (data?.user?.emailVerified !== true) return null;
    return typeof email === "string" && email.length > 0 ? email : null;
  } catch {
    return null;
  }
}
