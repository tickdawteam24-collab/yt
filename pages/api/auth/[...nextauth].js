// pages/api/auth/[...nextauth].js
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { supabase } from "../../../lib/supabase";

const useSecureCookies = (process.env.NEXTAUTH_URL || "").startsWith("https://");

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/youtube.upload",
          ].join(" "),
          access_type: "offline",
          include_granted_scopes: "true",
          // Uses browser's existing Google cookie (no email/password needed),
          // while ensuring refresh_token is issued on consent.
          prompt: "consent",
        },
      },
    }),
  ],

  // 30-day cookie-based session so returning users auto-login with zero clicks
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // refresh cookie daily
  },

  cookies: {
    sessionToken: {
      name: useSecureCookies
        ? "__Secure-next-auth.session-token"
        : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: useSecureCookies ? "none" : "lax",
        path: "/",
        secure: useSecureCookies,
        maxAge: 30 * 24 * 60 * 60,
      },
    },
  },

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        // User এর token Supabase এ save করো
        const payload = {
          email: user.email,
          name: user.name,
          access_token: account.access_token,
        };
        // Only overwrite refresh_token when Google provides a new one
        if (account.refresh_token) {
          payload.refresh_token = account.refresh_token;
        }
        const { error } = await supabase
          .from("users")
          .upsert(payload, { onConflict: "email" }); // same email হলে update করবে
        if (error) console.error("Supabase save error:", error.message);
      }
      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },

    async session({ session, token }) {
      // session এ শুধু basic info রাখো (token নয়)
      if (session?.user && token) {
        session.user.name = token.name;
        session.user.email = token.email;
      }
      return session;
    },
  },

  pages: {
    signIn: "/",
    error: "/",
  },

  secret: process.env.NEXTAUTH_SECRET,
};

export default NextAuth(authOptions);
