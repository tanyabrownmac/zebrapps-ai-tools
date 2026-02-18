import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth/next";
import GoogleProvider from "next-auth/providers/google";

import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ user }) {
      const email = user.email;
      if (!email) return false;

      const allowlisted = await prisma.adminAllowlistEmail.findUnique({
        where: { email: email.toLowerCase() },
        select: { email: true },
      });

      return !!allowlisted;
    },
    async jwt({ token, user }) {
      // On initial sign-in, persist allowlist decision into the token so middleware can check it.
      if (user?.email) {
        const allowlisted = await prisma.adminAllowlistEmail.findUnique({
          where: { email: user.email.toLowerCase() },
          select: { email: true },
        });
        token.isAdmin = !!allowlisted;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.isAdmin = !!token.isAdmin;
      return session;
    },
  },
  pages: {
    signIn: "/api/auth/signin",
  },
};

export function getServerAuthSession() {
  return getServerSession(authOptions);
}

