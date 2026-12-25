// pages/_app.js
import Head from "next/head";
import { SessionProvider } from "next-auth/react";

export default function App({ Component, pageProps: { session, ...pageProps } }) {
  return (
    <SessionProvider session={session}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>StudioDesk — Managed Video Publishing</title>
        <meta
          name="description"
          content="A streamlined workspace for teams to connect channels and publish approved videos."
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </Head>

      <Component {...pageProps} />

      <style jsx global>{`
        *,
        *::before,
        *::after {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
        }

        html,
        body {
          margin: 0;
          padding: 0;
          background-color: #ffffff;
          color: #0f172a;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI",
            Roboto, Oxygen, Ubuntu, sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        img {
          display: block;
          max-width: 100%;
        }

        button,
        input,
        select,
        textarea {
          font-family: inherit;
        }

        a {
          color: inherit;
        }

        :focus-visible {
          outline: 2px solid #0f172a;
          outline-offset: 2px;
        }

        /* Shared header/link styles (global so Next.js <Link> anchors always match) */
        .brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #0f172a;
          flex-shrink: 0;
        }

        .brand:hover {
          text-decoration: none;
          color: #0f172a;
        }

        .brand-mark {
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
          line-height: 1;
          white-space: nowrap;
        }

        .nav-link {
          font-size: 13.5px;
          font-weight: 500;
          color: #475569;
          text-decoration: none;
          transition: color 0.15s ease;
          white-space: nowrap;
        }

        .nav-link:hover {
          color: #0f172a;
          text-decoration: none;
        }

        .footer-link {
          text-decoration: none;
          color: #475569;
          transition: color 0.15s ease;
        }

        .footer-link:hover {
          color: #0f172a;
          text-decoration: none;
        }

        .back-link {
          text-decoration: none;
        }

        .back-link:hover {
          text-decoration: none;
        }
      `}</style>
    </SessionProvider>
  );
}
