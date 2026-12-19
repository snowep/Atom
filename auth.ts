import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { getCloudDatabase } from "@/lib/cloud-db";
import { accounts, sessions, users, verificationTokens } from "@/lib/cloud-db/schema";

const cloudDatabaseConfigured = Boolean(process.env.AUTH_DRIZZLE_URL);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...(cloudDatabaseConfigured
    ? {
        adapter: DrizzleAdapter(getCloudDatabase().db, {
          usersTable: users,
          accountsTable: accounts,
          sessionsTable: sessions,
          verificationTokensTable: verificationTokens,
        }),
      }
    : {}),
  providers: [Google],
  session: { strategy: cloudDatabaseConfigured ? "database" : "jwt" },
  callbacks: {
    session({ session, user }) {
      if (session.user) session.user.id = user.id;
      return session;
    },
  },
});
