import * as oidc from "openid-client";
import { Router, type IRouter, type Request, type Response } from "express";
import { GetCurrentAuthUserResponse } from "@formcraft/schemas";
import { db, usersTable } from "@formcraft/db";
import { eq } from "drizzle-orm";
import {
  clearSession,
  getOidcConfig,
  getSessionId,
  createSession,
  deleteSession,
  SESSION_COOKIE,
  SESSION_TTL,
  ISSUER_URL,
  type SessionData,
} from "../lib/auth";

const OIDC_COOKIE_TTL = 10 * 60 * 1000;

const router: IRouter = Router();

function getOrigin(req: Request): string {
  const host = req.headers["x-forwarded-host"] || req.headers["host"] || "localhost";
  const proto =
    req.headers["x-forwarded-proto"] ||
    (String(host).includes("localhost") || String(host).includes("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}

function getWebAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || process.env.WEB_APP_URL || "http://localhost:3000";
}

function getRedirectOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function getSafeReturnTo(value: unknown): string {
  if (typeof value !== "string") return getWebAppUrl();
  if (value.startsWith("/") && !value.startsWith("//")) return `${getWebAppUrl()}${value}`;

  const allowedOrigin = getRedirectOrigin(getWebAppUrl());
  const requestedOrigin = getRedirectOrigin(value);
  if (allowedOrigin && requestedOrigin === allowedOrigin) return value;

  return getWebAppUrl();
}

function getProviderReturnTo(value: unknown): string {
  const safe = getSafeReturnTo(value);
  const webOrigin = getRedirectOrigin(getWebAppUrl());
  if (webOrigin && safe.startsWith(webOrigin)) {
    return `${new URL(safe).pathname}${new URL(safe).search}`;
  }
  return "/";
}

function getCookieSecure(req: Request): boolean {
  const host = req.headers["x-forwarded-host"] || req.headers["host"] || "";
  return process.env.NODE_ENV === "production" && !String(host).includes("localhost");
}

function getCookieSameSite(req: Request): "lax" | "none" {
  const host =
    req.headers["x-forwarded-host"] || req.headers["host"] || "localhost";
  return String(host).includes("localhost") ? "lax" : "none";
}

function setSessionCookie(req: Request, res: Response, sid: string) {
  res.cookie(SESSION_COOKIE, sid, {
    httpOnly: true,
    secure: getCookieSecure(req),
    sameSite: getCookieSameSite(req),
    path: "/",
    maxAge: SESSION_TTL,
  });
}

function setOidcCookie(req: Request, res: Response, name: string, value: string) {
  res.cookie(name, value, {
    httpOnly: true,
    secure: getCookieSecure(req),
    sameSite: "lax",
    path: "/",
    maxAge: OIDC_COOKIE_TTL,
  });
}

async function upsertUser(claims: Record<string, unknown>) {
  const userData = {
    id: claims.sub as string,
    email: (claims.email as string) || null,
    firstName: (claims.first_name as string) || null,
    lastName: (claims.last_name as string) || null,
    profileImageUrl: (claims.profile_image_url || claims.picture) as string | null,
  };

  const [user] = await db
    .insert(usersTable)
    .values(userData)
    .onConflictDoUpdate({
      target: usersTable.id,
      set: { ...userData, updatedAt: new Date() },
    })
    .returning();
  return user;
}

async function getOrCreateDemoUser() {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, "demo@formcraft.app"));

  if (existing) return existing;

  return upsertUser({
    sub: "demo-user",
    email: "demo@formcraft.app",
    first_name: "Demo",
    last_name: "Creator",
    profile_image_url: null,
  });
}

router.get("/auth/user", (req: Request, res: Response) => {
  res.set({
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Expires: "0",
    Pragma: "no-cache",
    "Surrogate-Control": "no-store",
  });
  res.json(
    GetCurrentAuthUserResponse.parse({
      user: req.isAuthenticated() ? req.user : null,
    }),
  );
});

router.get("/login", async (req: Request, res: Response) => {
  const config = await getOidcConfig();
  const callbackUrl = `${getOrigin(req)}/api/callback`;
  const returnTo = getProviderReturnTo(req.query.returnTo);

  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  const codeVerifier = oidc.randomPKCECodeVerifier();
  const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);

  const redirectTo = oidc.buildAuthorizationUrl(config, {
    redirect_uri: callbackUrl,
    scope: "openid email profile offline_access",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "login consent",
    state,
    nonce,
  });

  setOidcCookie(req, res, "code_verifier", codeVerifier);
  setOidcCookie(req, res, "nonce", nonce);
  setOidcCookie(req, res, "state", state);
  setOidcCookie(req, res, "return_to", returnTo);

  res.redirect(redirectTo.href);
});

router.get("/callback", async (req: Request, res: Response) => {
  const config = await getOidcConfig();
  const callbackUrl = `${getOrigin(req)}/api/callback`;

  const codeVerifier = req.cookies?.code_verifier;
  const nonce = req.cookies?.nonce;
  const expectedState = req.cookies?.state;

  if (!codeVerifier || !expectedState) {
    res.redirect("/api/login");
    return;
  }

  const currentUrl = new URL(
    `${callbackUrl}?${new URL(req.url, `http://${req.headers.host}`).searchParams}`,
  );

  let tokens: oidc.TokenEndpointResponse & oidc.TokenEndpointResponseHelpers;
  try {
    tokens = await oidc.authorizationCodeGrant(config, currentUrl, {
      pkceCodeVerifier: codeVerifier,
      expectedNonce: nonce,
      expectedState,
      idTokenExpected: true,
    });
  } catch {
    res.redirect("/api/login");
    return;
  }

  const returnTo = getSafeReturnTo(req.cookies?.return_to);

  res.clearCookie("code_verifier", { path: "/" });
  res.clearCookie("nonce", { path: "/" });
  res.clearCookie("state", { path: "/" });
  res.clearCookie("return_to", { path: "/" });

  const claims = tokens.claims();
  if (!claims) {
    res.redirect("/api/login");
    return;
  }

  const dbUser = await upsertUser(claims as unknown as Record<string, unknown>);

  const now = Math.floor(Date.now() / 1000);
  const sessionData: SessionData = {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      profileImageUrl: dbUser.profileImageUrl,
    },
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: tokens.expiresIn() ? now + tokens.expiresIn()! : claims.exp,
  };

  const sid = await createSession(sessionData);
  setSessionCookie(req, res, sid);
  res.redirect(`${getWebAppUrl()}${returnTo}`);
});

router.get("/auth/demo", async (req: Request, res: Response) => {
  const returnTo = getSafeReturnTo(req.query.returnTo);
  const dbUser = await getOrCreateDemoUser();
  const sessionData: SessionData = {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      profileImageUrl: dbUser.profileImageUrl,
    },
    access_token: "demo",
    expires_at: Math.floor((Date.now() + SESSION_TTL) / 1000),
  };

  const sid = await createSession(sessionData);
  setSessionCookie(req, res, sid);
  res.redirect(returnTo);
});

router.get("/logout", async (req: Request, res: Response) => {
  const sid = getSessionId(req);
  await clearSession(res, sid);

  if (!process.env.CLIENT_ID || ISSUER_URL === "https://auth.example.com") {
    res.redirect(getSafeReturnTo(req.query.returnTo));
    return;
  }

  const config = await getOidcConfig();
  const endSessionUrl = oidc.buildEndSessionUrl(config, {
    client_id: process.env.CLIENT_ID,
    post_logout_redirect_uri: getSafeReturnTo(req.query.returnTo),
  });
  res.redirect(endSessionUrl.href);
});

export default router;


