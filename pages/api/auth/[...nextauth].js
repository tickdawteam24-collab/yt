// pages/api/auth/[...nextauth].js
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { supabase } from "../../../lib/supabase";

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/youtube.upload",
          ].join(" "),
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        // User এর token Supabase এ save করো
        const { error } = await supabase.from("users").upsert(
          {
            email: user.email,
            name: user.name,
            access_token: account.access_token,
            refresh_token: account.refresh_token,
          },
          { onConflict: "email" } // same email হলে update করবে
        );
        if (error) console.error("Supabase save error:", error.message);
      }
      return true;
    },

    async session({ session }) {
      // session এ শুধু basic info রাখো (token নয়)
      return session;
    },
  },

  pages: {
    signIn: "/",
  },

  secret: process.env.NEXTAUTH_SECRET,
};

export default NextAuth(authOptions);
