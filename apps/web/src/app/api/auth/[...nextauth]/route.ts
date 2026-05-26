import NextAuth from "next-auth";
import type { NextAuthConfig, Session } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import type { JWT } from "next-auth/jwt";
import GoogleProvider from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@formcraft/db";

// Ensure NextAuth v5 is set up per the plan
export const authOptions = {
  adapter: DrizzleAdapter(db) as Adapter,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  session: { strategy: "jwt" as const },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "formcraft-local-demo-secret",
  callbacks: {
    session({ session, token }: { session: Session; token: JWT }) {
      if (session.user) {
        (session.user as Session["user"] & { id: string }).id = token.sub!;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
} satisfies NextAuthConfig;

export const { handlers: { GET, POST }, auth } = NextAuth(authOptions);
