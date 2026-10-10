import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  providers: [],
  session: { strategy: "jwt" },
  pages: { signIn: "/", error: "/" },
  callbacks: {
    // Runs in middleware (edge) and on the server, so it only reads the token.
    session({ session, token }) {
      const id = typeof token.id === "string" ? token.id : token.sub;
      session.user.id = id ?? "";
      session.user.role = token.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "USER";
      return session;
    },
  },
} satisfies NextAuthConfig;
