import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { loginSchema } from "@/lib/validation";

// Hash factice pour garder un temps de réponse constant si le pseudo n'existe pas.
const DUMMY_HASH = "$2a$10$CwTycUXWue0Thq9StjUM0uJ8.4pKrVE5oqkNoqUyKxHBPRQWw0rUy";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: { username: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { username, password } = parsed.data;
        const user = db.select().from(schema.users).where(eq(schema.users.username, username)).get();
        const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !ok) return null;
        return { id: String(user.id), name: user.username };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.uid = Number(user.id);
      return token;
    },
    session({ session, token }) {
      if (token.uid) (session.user as unknown as { id: number }).id = token.uid as number;
      return session;
    },
  },
});
