// pages/index.js
import { useState } from "react";
import { useRouter } from "next/router";
import { useSession, signIn, signOut } from "next-auth/react";

export async function getServerSideProps(context) {
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
  let session = null;
  try {
    const { getServerSession } = await import("next-auth/next");
    const { authOptions } = await import("./api/auth/[...nextauth]");
    session = await getServerSession(context.req, context.res, authOptions);
  } catch (err) {
    console.warn("Session lookup skipped:", err?.message);
  }

  return {
    props: {
      session,
      googleConfigured,
    },
  };
}

export default function Home({ googleConfigured }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState("");
  const authError = localError || (router.query.error ? "Google login বাতিল হয়েছে বা সম্পন্ন হয়নি। আবার চেষ্টা করো।" : "");

  const handleGoogleLogin = async () => {
    setLocalError("");
    if (!googleConfigured) {
      setLocalError(
        "Google OAuth configure করা হয়নি (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET set করো)।"
      );
      return;
    }
    setSigningIn(true);
    await signIn("google", { callbackUrl: "/" });
  };

  if (status === "loading") return (
    <div style={styles.page}>
      <p style={{ color: "#666" }}>Loading...</p>
    </div>
  );

  if (session) return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.successIcon}>✅</div>
        <h1 style={styles.title}>Permission দেওয়া হয়েছে!</h1>
        <p style={styles.sub}>
          <strong>{session.user.name}</strong> এর YouTube channel এ
          video upload করার permission সফলভাবে দেওয়া হয়েছে।
        </p>
        <p style={styles.email}>{session.user.email}</p>
        <button style={styles.logoutBtn} onClick={() => signOut()}>
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>▶</div>
        <h1 style={styles.title}>YouTube Permission দাও</h1>
        <p style={styles.sub}>
          নিচের button এ click করে Google account দিয়ে login করো।
          তোমার YouTube channel এ video upload করার permission দিতে হবে।
        </p>

        <div style={styles.permBox}>
          <p style={styles.permTitle}>📋 কী হবে:</p>
          <ul style={styles.permList}>
            <li>তোমার YouTube channel এ video upload করা হবে</li>
            <li>তোমার অন্য কোনো data access করা হবে না</li>
            <li>যেকোনো সময় permission বাতিল করতে পারবে</li>
          </ul>
        </div>

        <button
          style={{ ...styles.btn, opacity: signingIn ? 0.75 : 1 }}
          onClick={handleGoogleLogin}
          disabled={signingIn}
        >
          <span style={{ marginRight: 8 }}>G</span>
          {signingIn ? "Google open হচ্ছে..." : "Google দিয়ে 1-Click Permission দাও"}
        </button>

        {authError && <p style={styles.errorText}>{authError}</p>}

        <p style={styles.cookieHint}>
          Browser এ আগে থেকেই Google login থাকলে email/password লাগবে না।
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f0f2f5",
    fontFamily: "sans-serif",
    padding: 16,
  },
  card: {
    background: "#fff",
    borderRadius: 16,
    padding: "40px 48px",
    maxWidth: 420,
    width: "100%",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
    textAlign: "center",
  },
  logo: { fontSize: 48, marginBottom: 8 },
  successIcon: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 26, fontWeight: 700, margin: "0 0 12px" },
  sub: { color: "#555", fontSize: 15, lineHeight: 1.7, margin: "0 0 8px" },
  email: { color: "#888", fontSize: 13, margin: "0 0 20px" },
  permBox: {
    background: "#f8f9ff",
    border: "1px solid #e0e4ff",
    borderRadius: 10,
    padding: "16px 20px",
    textAlign: "left",
    marginBottom: 24,
    marginTop: 16,
  },
  permTitle: { fontWeight: 600, margin: "0 0 8px", fontSize: 14, color: "#333" },
  permList: { margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.9, color: "#555" },
  btn: {
    width: "100%",
    padding: "14px 0",
    background: "#4285F4",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer",
  },
  logoutBtn: {
    background: "none",
    border: "1px solid #ddd",
    borderRadius: 8,
    padding: "8px 20px",
    cursor: "pointer",
    fontSize: 14,
    color: "#666",
    marginTop: 8,
  },
  errorText: {
    color: "#d93025",
    fontSize: 13,
    marginTop: 12,
    marginBottom: 0,
    lineHeight: 1.5,
  },
  cookieHint: {
    color: "#777",
    fontSize: 12,
    marginTop: 12,
    marginBottom: 0,
    lineHeight: 1.5,
  },
};
