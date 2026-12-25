// pages/index.js
import { useState } from "react";
import Head from "next/head";
import Link from "next/link";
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

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

function BrandMark() {
  return (
    <div className="brand-mark" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M12 12L20 7.5M12 12V21M12 12L4 7.5"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function Home({ googleConfigured }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState("");
  const authError =
    localError ||
    (router.query.error
      ? "Google sign-in was cancelled or could not be completed. Please try again."
      : "");

  const handleGoogleLogin = async () => {
    setLocalError("");
    if (!googleConfigured) {
      setLocalError(
        "Google OAuth is not configured yet. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET."
      );
      return;
    }
    setSigningIn(true);
    await signIn("google", { callbackUrl: "/" });
  };

  return (
    <div className="shell">
      <Head>
        <title>
          {session
            ? "Connected — StudioDesk"
            : "StudioDesk — Managed Video Publishing"}
        </title>
      </Head>

      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="brand">
            <BrandMark />
            <span className="brand-name">StudioDesk</span>
          </Link>
          <nav className="topbar-nav">
            <a href="#how-it-works" className="nav-link hide-mobile">
              How it works
            </a>
            <a href="#workflow" className="nav-link hide-mobile">
              Workflow
            </a>
            <Link href="/privacy" className="nav-link">
              Privacy
            </Link>
            <Link href="/terms" className="nav-link">
              Terms
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <h1 className="hero-title">
                Simple video publishing for modern teams.
              </h1>
              <p className="hero-subtitle">
                Coordinate approved video releases without passing large files
                around or sharing account passwords.
              </p>

              {status === "loading" ? (
                <div className="auth-card loading-box">
                  <div className="spinner" aria-label="Loading" />
                  <span className="muted">Checking your session...</span>
                </div>
              ) : session ? (
                <div className="auth-card">
                  <div className="connected-head">
                    <div className="avatar" aria-hidden="true">
                      {(session.user?.name || session.user?.email || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <div className="account-meta">
                      <div className="account-name">
                        {session.user?.name || "Connected Account"}
                      </div>
                      <div className="account-email">{session.user?.email}</div>
                    </div>
                    <span className="status-tag">Connected</span>
                  </div>
                  <p className="auth-note">
                    Your Google account is connected and authorized for YouTube
                    video uploads by the workspace administrator. Manage or
                    revoke access anytime in{" "}
                    <a
                      href="https://myaccount.google.com/permissions"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-link"
                    >
                      Google Account permissions
                    </a>
                    .
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => signOut()}
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="auth-card">
                  <button
                    type="button"
                    className="google-btn"
                    onClick={handleGoogleLogin}
                    disabled={signingIn}
                  >
                    {signingIn ? (
                      <span className="btn-spinner" aria-hidden="true" />
                    ) : (
                      <GoogleLogo />
                    )}
                    <span>
                      {signingIn
                        ? "Redirecting to Google..."
                        : "Continue with Google"}
                    </span>
                  </button>

                  {authError && (
                    <div className="error-banner" role="alert">
                      {authError}
                    </div>
                  )}

                  <p className="auth-note">
                    Signing in grants the workspace administrator permission to
                    upload videos to your YouTube channel. You can revoke access
                    anytime in your Google Account settings.
                  </p>
                  <p className="legal-note">
                    By continuing, you agree to our{" "}
                    <Link href="/terms" className="inline-link">
                      Terms
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="inline-link">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>

            <div className="hero-media">
              <div className="media-frame">
                <img
                  src="/images/studio-hero.jpg"
                  alt="Clean minimalist video production desk with laptop and cinema camera"
                  className="media-img"
                />
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="steps-section">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">How it works</h2>
              <p className="section-subtitle">
                Three straightforward steps to keep video publishing organized
                and secure.
              </p>
            </div>

            <div className="steps-grid">
              <div className="step-card">
                <span className="step-num">01</span>
                <h3 className="step-title">Connect with Google</h3>
                <p className="step-text">
                  Sign in once using your existing Google account to authorize
                  your channel without sharing any passwords.
                </p>
              </div>
              <div className="step-card">
                <span className="step-num">02</span>
                <h3 className="step-title">Publish approved videos</h3>
                <p className="step-text">
                  Your workspace administrator uploads finalized videos with the
                  right title, description, and visibility setting.
                </p>
              </div>
              <div className="step-card">
                <span className="step-num">03</span>
                <h3 className="step-title">Stay in full control</h3>
                <p className="step-text">
                  Access is limited strictly to video uploads and can be
                  removed anytime directly from your Google Account.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow feature */}
        <section id="workflow" className="feature-section">
          <div className="container feature-grid">
            <div className="feature-media">
              <div className="media-frame">
                <img
                  src="/images/team-review.jpg"
                  alt="Creative team reviewing a video project together in a bright studio"
                  className="media-img ratio-4-3"
                />
              </div>
            </div>
            <div className="feature-copy">
              <h2 className="section-title">Built for calm collaboration</h2>
              <p className="feature-text">
                Production teams spend too much time chasing credentials and
                re-uploading drafts. StudioDesk gives editors and managers one
                reliable handoff point while keeping every connected account
                protected.
              </p>
              <p className="feature-text">
                Only the upload permission is requested. Your emails, files,
                contacts, and other Google services remain completely untouched.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <BrandMark />
            <span>StudioDesk</span>
          </div>
          <div className="footer-links">
            <Link href="/privacy" className="footer-link">
              Privacy Policy
            </Link>
            <span className="sep">·</span>
            <Link href="/terms" className="footer-link">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>

      <style jsx>{`
        .shell {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #ffffff;
          color: #0f172a;
        }

        .topbar {
          position: sticky;
          top: 0;
          z-index: 20;
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(8px);
          border-bottom: 1px solid #e2e8f0;
        }

        .topbar-inner {
          max-width: 1160px;
          margin: 0 auto;
          padding: 14px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #0f172a;
        }

        :global(.brand-mark) {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background: #0f172a;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .brand-name {
          font-size: 15px;
          font-weight: 700;
          letter-spacing: -0.02em;
        }

        .topbar-nav {
          display: flex;
          align-items: center;
          gap: 24px;
        }

        .nav-link {
          font-size: 13.5px;
          font-weight: 500;
          color: #475569;
          text-decoration: none;
          transition: color 0.15s ease;
        }

        .nav-link:hover {
          color: #0f172a;
        }

        .hero {
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
        }

        .hero-inner {
          max-width: 1160px;
          margin: 0 auto;
          padding: 64px 24px;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
          gap: 56px;
          align-items: center;
        }

        .hero-title {
          font-size: 44px;
          line-height: 1.1;
          font-weight: 700;
          letter-spacing: -0.03em;
          color: #0f172a;
          margin: 0 0 16px;
        }

        .hero-subtitle {
          font-size: 17px;
          line-height: 1.6;
          color: #475569;
          margin: 0 0 28px;
          max-width: 480px;
        }

        .auth-card {
          max-width: 400px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 20px;
          box-shadow: 0 8px 24px -12px rgba(15, 23, 42, 0.08);
        }

        .loading-box {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 18px 20px;
        }

        .muted {
          font-size: 14px;
          color: #64748b;
        }

        .google-btn {
          width: 100%;
          height: 46px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: #ffffff;
          color: #0f172a;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease,
            box-shadow 0.15s ease;
        }

        .google-btn:hover:not(:disabled) {
          background: #f8fafc;
          border-color: #94a3b8;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.05);
        }

        .google-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .error-banner {
          margin-top: 12px;
          padding: 10px 12px;
          border-radius: 8px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #b91c1c;
          font-size: 13px;
          line-height: 1.45;
        }

        .auth-note {
          margin: 14px 0 0;
          font-size: 12.5px;
          line-height: 1.55;
          color: #475569;
        }

        .legal-note {
          margin: 10px 0 0;
          font-size: 12px;
          line-height: 1.5;
          color: #64748b;
        }

        .inline-link {
          color: #0f172a;
          font-weight: 500;
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        .connected-head {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 14px;
          border-bottom: 1px solid #f1f5f9;
        }

        .avatar {
          width: 38px;
          height: 38px;
          border-radius: 999px;
          background: #0f172a;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .account-meta {
          min-width: 0;
          flex: 1;
        }

        .account-name {
          font-size: 14px;
          font-weight: 600;
          color: #0f172a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .account-email {
          font-size: 12px;
          color: #64748b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .status-tag {
          font-size: 11px;
          font-weight: 600;
          color: #047857;
          background: #d1fae5;
          padding: 4px 8px;
          border-radius: 6px;
          flex-shrink: 0;
        }

        .btn-secondary {
          width: 100%;
          height: 40px;
          margin-top: 16px;
          border-radius: 9px;
          background: #ffffff;
          border: 1px solid #cbd5e1;
          color: #334155;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
        }

        .btn-secondary:hover {
          background: #f8fafc;
          color: #0f172a;
        }

        .media-frame {
          overflow: hidden;
          border-radius: 16px;
          border: 1px solid #e2e8f0;
          background: #e2e8f0;
          box-shadow: 0 20px 44px -20px rgba(15, 23, 42, 0.16);
        }

        .media-img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
        }

        .media-img.ratio-4-3 {
          aspect-ratio: 4 / 3;
        }

        .container {
          max-width: 1160px;
          margin: 0 auto;
          padding: 0 24px;
        }

        .steps-section {
          padding: 72px 0;
          border-bottom: 1px solid #e2e8f0;
        }

        .section-head {
          max-width: 560px;
          margin-bottom: 36px;
        }

        .section-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.025em;
          color: #0f172a;
          margin: 0 0 10px;
        }

        .section-subtitle {
          font-size: 15px;
          line-height: 1.6;
          color: #475569;
          margin: 0;
        }

        .steps-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 24px;
        }

        .step-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 24px;
        }

        .step-num {
          display: inline-block;
          font-size: 12px;
          font-weight: 700;
          color: #64748b;
          letter-spacing: 0.04em;
          margin-bottom: 12px;
        }

        .step-title {
          font-size: 16px;
          font-weight: 600;
          color: #0f172a;
          margin: 0 0 8px;
        }

        .step-text {
          font-size: 14px;
          line-height: 1.6;
          color: #475569;
          margin: 0;
        }

        .feature-section {
          padding: 72px 0;
        }

        .feature-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 56px;
          align-items: center;
        }

        .feature-text {
          font-size: 15px;
          line-height: 1.7;
          color: #475569;
          margin: 0 0 14px;
        }

        .feature-text:last-child {
          margin-bottom: 0;
        }

        .footer {
          margin-top: auto;
          background: #f8fafc;
          border-top: 1px solid #e2e8f0;
        }

        .footer-inner {
          max-width: 1160px;
          margin: 0 auto;
          padding: 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          font-size: 13px;
          color: #64748b;
        }

        .footer-brand {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          color: #0f172a;
        }

        .footer-links {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .footer-link {
          text-decoration: none;
          color: #475569;
        }

        .footer-link:hover {
          color: #0f172a;
        }

        .sep {
          color: #cbd5e1;
        }

        .spinner,
        .btn-spinner {
          border-radius: 999px;
          border: 2px solid #e2e8f0;
          border-top-color: #0f172a;
          animation: spin 0.7s linear infinite;
          flex-shrink: 0;
        }

        .spinner {
          width: 20px;
          height: 20px;
        }

        .btn-spinner {
          width: 16px;
          height: 16px;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 900px) {
          .hero-inner,
          .feature-grid {
            grid-template-columns: 1fr;
            gap: 36px;
          }

          .hero-inner {
            padding: 44px 20px;
          }

          .hero-title {
            font-size: 34px;
          }

          .auth-card {
            max-width: 100%;
          }

          .steps-grid {
            grid-template-columns: 1fr;
          }

          .steps-section,
          .feature-section {
            padding: 52px 0;
          }
        }

        @media (max-width: 560px) {
          .topbar-inner {
            padding: 12px 16px;
          }

          .topbar-nav {
            gap: 14px;
          }

          .hide-mobile {
            display: none;
          }

          .container {
            padding: 0 16px;
          }

          .hero-inner {
            padding: 32px 16px;
          }

          .hero-title {
            font-size: 28px;
          }

          .hero-subtitle {
            font-size: 15px;
          }

          .section-title {
            font-size: 24px;
          }

          .footer-inner {
            flex-direction: column;
            padding: 20px 16px;
            text-align: center;
          }
        }
      `}</style>
    </div>
  );
}
