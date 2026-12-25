// pages/privacy.js
import Head from "next/head";
import Link from "next/link";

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

export default function PrivacyPolicy() {
  return (
    <div className="shell">
      <Head>
        <title>Privacy Policy — StudioDesk</title>
      </Head>

      <header className="topbar">
        <Link href="/" className="brand">
          <BrandMark />
          <span className="brand-name">StudioDesk</span>
        </Link>
        <Link href="/" className="nav-link">
          Home
        </Link>
      </header>

      <main className="main">
        <article className="card">
          <h1 className="title">Privacy Policy</h1>
          <p className="updated">Last updated: December 2026</p>

          <h2 className="heading">1. Information We Collect</h2>
          <p className="text">
            When you sign in with Google and grant YouTube upload permission, we
            collect your basic Google profile information (name and email
            address) along with the OAuth access and refresh tokens required to
            upload videos to your YouTube channel on your behalf.
          </p>

          <h2 className="heading">2. How We Use Your Information</h2>
          <p className="text">
            Your Google account data and YouTube OAuth tokens are used strictly
            to identify your authorized channel and upload videos you approve
            via the{" "}
            <code className="code">
              https://www.googleapis.com/auth/youtube.upload
            </code>{" "}
            scope. We do not access other Google data, sell your information, or
            share it with third parties.
          </p>

          <h2 className="heading">3. Data Storage &amp; Security</h2>
          <p className="text">
            OAuth tokens are stored securely server-side in our protected
            database and are never exposed in client-side browser sessions.
            Session state uses HTTP-only cookies.
          </p>

          <h2 className="heading">4. Revoking Access</h2>
          <p className="text">
            You can revoke this app&apos;s permission at any time from your
            Google Account security settings at{" "}
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noreferrer"
              className="inline-link"
            >
              myaccount.google.com/permissions
            </a>
            .
          </p>

          <h2 className="heading">5. Contact</h2>
          <p className="text">
            For privacy questions or data deletion requests, contact{" "}
            <a href="mailto:tickdaw.team24@gmail.com" className="inline-link">
              tickdaw.team24@gmail.com
            </a>
            .
          </p>

          <div className="divider" />
          <Link href="/" className="back-link">
            ← Back to Home
          </Link>
        </article>
      </main>

      <style jsx>{`
        .shell {
          min-height: 100vh;
          background: #f8fafc;
        }
        .topbar {
          max-width: 820px;
          margin: 0 auto;
          padding: 20px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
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
        }
        .brand-name {
          font-size: 15px;
          font-weight: 700;
          letter-spacing: -0.02em;
        }
        .nav-link {
          font-size: 13px;
          font-weight: 500;
          color: #475569;
          text-decoration: none;
        }
        .nav-link:hover {
          color: #0f172a;
        }
        .main {
          max-width: 820px;
          margin: 0 auto;
          padding: 12px 24px 64px;
        }
        .card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 40px;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
        }
        .title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.025em;
          margin: 0 0 6px;
          color: #0f172a;
        }
        .updated {
          font-size: 13px;
          color: #64748b;
          margin: 0 0 28px;
        }
        .heading {
          font-size: 16px;
          font-weight: 600;
          color: #0f172a;
          margin: 24px 0 8px;
        }
        .text {
          font-size: 14px;
          line-height: 1.75;
          color: #475569;
          margin: 0;
        }
        .code {
          background: #f1f5f9;
          padding: 2px 6px;
          border-radius: 6px;
          font-size: 12.5px;
          color: #0f172a;
          word-break: break-word;
        }
        .inline-link {
          color: #0f172a;
          font-weight: 500;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .divider {
          height: 1px;
          background: #e2e8f0;
          margin: 28px 0 18px;
        }
        .back-link {
          font-size: 14px;
          font-weight: 600;
          color: #0f172a;
          text-decoration: none;
        }
        @media (max-width: 560px) {
          .topbar,
          .main {
            padding-left: 16px;
            padding-right: 16px;
          }
          .card {
            padding: 24px 20px;
          }
          .title {
            font-size: 24px;
          }
        }
      `}</style>
    </div>
  );
}
