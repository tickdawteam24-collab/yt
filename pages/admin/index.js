// pages/admin/index.js
import { useState } from "react";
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

function formatFileSize(bytes) {
  if (!bytes) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
}

export default function AdminPanel() {
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [users, setUsers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [privacy, setPrivacy] = useState("private");
  const [videoFile, setVideoFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const fetchUsers = async (adminPassword) => {
    const res = await fetch("/api/admin/users", {
      headers: { "x-admin-password": adminPassword },
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
      return { ok: true };
    }
    if (res.status === 401) {
      return { ok: false, message: "Invalid admin password." };
    }
    const data = await res.json().catch(() => ({}));
    return { ok: false, message: data.error || `Server error (${res.status})` };
  };

  const handleLogin = async () => {
    if (!password.trim()) {
      setError("Please enter the admin password.");
      return;
    }
    setLoggingIn(true);
    setError("");
    try {
      const outcome = await fetchUsers(password);
      if (outcome.ok) {
        setLoggedIn(true);
        setError("");
      } else {
        setError(outcome.message);
      }
    } catch (e) {
      setError("Network error. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleRefreshUsers = async () => {
    setRefreshing(true);
    setError("");
    try {
      const outcome = await fetchUsers(password);
      if (!outcome.ok) {
        setError(outcome.message);
      }
    } catch (e) {
      setError("Could not refresh channels.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = () => {
    setLoggedIn(false);
    setPassword("");
    setUsers([]);
    setSelectedEmail("");
    setTitle("");
    setDescription("");
    setVideoFile(null);
    setUploadProgress(null);
    setResult(null);
    setError("");
  };

  const uploadFileToSessionUrl = (uploadUrl, file) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", uploadUrl, true);
      xhr.setRequestHeader("Content-Type", file.type || "video/mp4");

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        let parsed = null;
        try {
          parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          parsed = null;
        }
        if (xhr.status >= 200 && xhr.status < 300 && parsed?.id) {
          resolve(parsed);
        } else {
          const message =
            parsed?.error?.message ||
            `YouTube upload failed (${xhr.status}).`;
          reject(new Error(message));
        }
      };

      xhr.onerror = () => {
        reject(
          new Error(
            "Connection interrupted while uploading directly to YouTube. Please check your internet connection and try again."
          )
        );
      };

      xhr.onabort = () => {
        reject(new Error("Upload was cancelled."));
      };

      xhr.send(file);
    });

  const handleUpload = async () => {
    if (!selectedEmail || !videoFile || !title.trim()) {
      setError("Please select a channel, enter a title, and choose a video file.");
      return;
    }
    setError("");
    setUploading(true);
    setUploadProgress(0);
    setResult(null);

    try {
      const initRes = await fetch("/api/admin/upload-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({
          email: selectedEmail,
          title: title.trim(),
          description,
          privacy,
          fileSize: videoFile.size,
          contentType: videoFile.type || "video/mp4",
        }),
      });

      const rawInit = await initRes.text();
      let initData = null;
      try {
        initData = rawInit ? JSON.parse(rawInit) : null;
      } catch {
        initData = null;
      }

      if (!initRes.ok || !initData?.uploadUrl) {
        setError(
          initData?.error ||
            `Failed to start upload (HTTP ${initRes.status}).`
        );
        return;
      }

      const uploaded = await uploadFileToSessionUrl(
        initData.uploadUrl,
        videoFile
      );

      setResult({
        success: true,
        videoId: uploaded.id,
        videoUrl: `https://youtube.com/watch?v=${uploaded.id}`,
      });
      setTitle("");
      setDescription("");
      setVideoFile(null);
      setSelectedEmail("");
    } catch (e) {
      setError(e?.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  if (!loggedIn) {
    return (
      <div className="auth-shell">
        <Head>
          <title>Admin Sign In — StudioDesk</title>
        </Head>

        <header className="auth-header">
          <Link href="/" className="brand">
            <BrandMark />
            <span className="brand-name">StudioDesk</span>
          </Link>
        </header>

        <main className="auth-main">
          <section className="auth-card">
            <div className="lock-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect
                  x="5"
                  y="11"
                  width="14"
                  height="10"
                  rx="2"
                  stroke="#0F172A"
                  strokeWidth="2"
                />
                <path
                  d="M8 11V7a4 4 0 0 1 8 0v4"
                  stroke="#0F172A"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <h1 className="auth-title">Admin Console</h1>
            <p className="auth-subtitle">
              Enter your administrator password to manage authorized channels
              and upload videos.
            </p>

            <label className="field-label" htmlFor="admin-password">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              className="input"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              autoComplete="current-password"
            />

            {error && (
              <div className="alert-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="button"
              className="btn-primary"
              onClick={handleLogin}
              disabled={loggingIn}
            >
              {loggingIn ? "Signing in..." : "Sign in"}
            </button>

            <Link href="/" className="back-link">
              ← Back to authorization page
            </Link>
          </section>
        </main>

        <style jsx>{`
          .auth-shell {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            background: radial-gradient(
                900px 460px at 50% -10%,
                #e2e8f0 0%,
                rgba(248, 250, 252, 0) 65%
              ),
              #f8fafc;
          }

          .auth-header {
            max-width: 1120px;
            width: 100%;
            margin: 0 auto;
            padding: 20px 24px;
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

          .auth-main {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px 16px 64px;
          }

          .auth-card {
            width: 100%;
            max-width: 410px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            padding: 36px 32px;
            box-shadow: 0 12px 32px -12px rgba(15, 23, 42, 0.08),
              0 2px 6px rgba(15, 23, 42, 0.03);
          }

          .lock-icon {
            width: 44px;
            height: 44px;
            border-radius: 10px;
            background: #f1f5f9;
            border: 1px solid #e2e8f0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 18px;
          }

          .auth-title {
            font-size: 22px;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: #0f172a;
            margin: 0 0 8px;
          }

          .auth-subtitle {
            font-size: 14px;
            line-height: 1.55;
            color: #475569;
            margin: 0 0 24px;
          }

          .field-label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            color: #334155;
            margin-bottom: 6px;
          }

          .input {
            width: 100%;
            height: 42px;
            padding: 0 12px;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            font-size: 14px;
            color: #0f172a;
            background: #ffffff;
            transition: border-color 0.15s ease, box-shadow 0.15s ease;
          }

          .input:focus {
            outline: none;
            border-color: #0f172a;
            box-shadow: 0 0 0 3px rgba(15, 23, 42, 0.08);
          }

          .alert-error {
            margin-top: 12px;
            padding: 10px 12px;
            border-radius: 8px;
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #b91c1c;
            font-size: 13px;
            line-height: 1.4;
          }

          .btn-primary {
            width: 100%;
            height: 44px;
            margin-top: 18px;
            border: none;
            border-radius: 10px;
            background: #0f172a;
            color: #ffffff;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 0.15s ease;
          }

          .btn-primary:hover:not(:disabled) {
            background: #1e293b;
          }

          .btn-primary:disabled {
            opacity: 0.7;
            cursor: not-allowed;
          }

          .back-link {
            display: block;
            text-align: center;
            margin-top: 18px;
            font-size: 13px;
            color: #64748b;
            text-decoration: none;
          }

          .back-link:hover {
            color: #0f172a;
          }

          @media (max-width: 480px) {
            .auth-card {
              padding: 28px 20px;
            }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="dash-shell">
      <Head>
        <title>Admin Dashboard — StudioDesk</title>
      </Head>

      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <Link href="/" className="brand">
              <BrandMark />
              <span className="brand-name">StudioDesk</span>
            </Link>
            <span className="divider">/</span>
            <span className="section-label">Admin Console</span>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={handleRefreshUsers}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={handleLogout}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main">
        <div className="page-head">
          <div>
            <h1 className="page-title">Video Upload</h1>
            <p className="page-subtitle">
              Select an authorized YouTube channel and publish a video directly.
            </p>
          </div>
          <div className="stat-box">
            <span className="stat-value">{users.length}</span>
            <span className="stat-label">
              {users.length === 1 ? "Connected channel" : "Connected channels"}
            </span>
          </div>
        </div>

        <div className="grid">
          <section className="panel">
            <h2 className="panel-title">Upload Details</h2>

            <div className="field">
              <label className="field-label" htmlFor="channel-select">
                Target Channel *
              </label>
              <select
                id="channel-select"
                className="input"
                value={selectedEmail}
                onChange={(e) => setSelectedEmail(e.target.value)}
              >
                <option value="">Select an authorized channel...</option>
                {users.map((u) => (
                  <option key={u.email} value={u.email}>
                    {u.name ? `${u.name} (${u.email})` : u.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="video-title">
                Video Title *
              </label>
              <input
                id="video-title"
                type="text"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a descriptive video title"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="video-description">
                Description
              </label>
              <textarea
                id="video-description"
                className="textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional video description"
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label className="field-label" htmlFor="video-privacy">
                  Visibility
                </label>
                <select
                  id="video-privacy"
                  className="input"
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value)}
                >
                  <option value="private">Private</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="public">Public</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="video-file">
                Video File * <span className="hint">(Max 256 MB)</span>
              </label>
              <label
                htmlFor="video-file"
                className={`dropzone ${videoFile ? "has-file" : ""}`}
              >
                <input
                  id="video-file"
                  type="file"
                  accept="video/*"
                  className="file-input"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                />
                {videoFile ? (
                  <div className="file-info">
                    <span className="file-name">{videoFile.name}</span>
                    <span className="file-size">
                      {formatFileSize(videoFile.size)} · Click to replace
                    </span>
                  </div>
                ) : (
                  <div className="file-placeholder">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                        stroke="#64748B"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>Click to select a video file</span>
                  </div>
                )}
              </label>
            </div>

            {error && (
              <div className="alert-error" role="alert">
                {error}
              </div>
            )}

            {result && (
              <div className="alert-success" role="status">
                <div>
                  <strong>Upload complete</strong>
                  <p className="success-sub">
                    Your video has been published to YouTube.
                  </p>
                </div>
                <a
                  href={result.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="success-link"
                >
                  Open on YouTube →
                </a>
              </div>
            )}

            <button
              type="button"
              className="btn-upload"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading
                ? uploadProgress !== null && uploadProgress > 0
                  ? `Uploading to YouTube... ${uploadProgress}%`
                  : "Uploading to YouTube..."
                : "Upload Video"}
            </button>
          </section>

          <aside className="panel side-panel">
            <div className="side-head">
              <h2 className="panel-title">Authorized Channels</h2>
              <span className="count-tag">{users.length}</span>
            </div>

            {users.length === 0 ? (
              <div className="empty-state">
                <p className="empty-title">No channels connected yet</p>
                <p className="empty-sub">
                  Share the home page URL with users so they can authorize their
                  YouTube channel.
                </p>
              </div>
            ) : (
              <ul className="channel-list">
                {users.map((u) => {
                  const isSelected = selectedEmail === u.email;
                  return (
                    <li key={u.email}>
                      <button
                        type="button"
                        className={`channel-row ${
                          isSelected ? "selected" : ""
                        }`}
                        onClick={() => setSelectedEmail(u.email)}
                      >
                        <div className="avatar" aria-hidden="true">
                          {(u.name || u.email).charAt(0).toUpperCase()}
                        </div>
                        <div className="channel-meta">
                          <span className="channel-name">
                            {u.name || "Connected User"}
                          </span>
                          <span className="channel-email">{u.email}</span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      </main>

      <style jsx>{`
        .dash-shell {
          min-height: 100vh;
          background: #f8fafc;
        }

        .topbar {
          background: #ffffff;
          border-bottom: 1px solid #e2e8f0;
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .topbar-inner {
          max-width: 1120px;
          margin: 0 auto;
          padding: 14px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .topbar-left {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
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
          white-space: nowrap;
        }

        .divider {
          color: #cbd5e1;
          font-size: 15px;
        }

        .section-label {
          font-size: 13px;
          font-weight: 500;
          color: #64748b;
          white-space: nowrap;
        }

        .topbar-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .btn-ghost {
          height: 36px;
          padding: 0 12px;
          background: transparent;
          border: none;
          border-radius: 8px;
          color: #475569;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
        }

        .btn-ghost:hover:not(:disabled) {
          background: #f1f5f9;
          color: #0f172a;
        }

        .btn-outline {
          height: 36px;
          padding: 0 14px;
          background: #ffffff;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          color: #334155;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }

        .btn-outline:hover {
          background: #f8fafc;
          color: #0f172a;
        }

        .dash-main {
          max-width: 1120px;
          margin: 0 auto;
          padding: 32px 24px 64px;
        }

        .page-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 24px;
        }

        .page-title {
          font-size: 26px;
          font-weight: 700;
          letter-spacing: -0.025em;
          color: #0f172a;
          margin: 0 0 6px;
        }

        .page-subtitle {
          font-size: 14px;
          color: #64748b;
          margin: 0;
        }

        .stat-box {
          display: flex;
          align-items: baseline;
          gap: 8px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 10px 16px;
          flex-shrink: 0;
        }

        .stat-value {
          font-size: 20px;
          font-weight: 700;
          color: #0f172a;
        }

        .stat-label {
          font-size: 13px;
          color: #64748b;
        }

        .grid {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(280px, 1fr);
          gap: 24px;
          align-items: start;
        }

        .panel {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 28px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.03);
        }

        .side-panel {
          padding: 24px;
        }

        .panel-title {
          font-size: 16px;
          font-weight: 600;
          color: #0f172a;
          margin: 0 0 20px;
        }

        .side-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
        }

        .side-head .panel-title {
          margin: 0;
        }

        .count-tag {
          font-size: 12px;
          font-weight: 600;
          color: #334155;
          background: #f1f5f9;
          padding: 2px 8px;
          border-radius: 6px;
        }

        .field {
          margin-bottom: 18px;
        }

        .field-row {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }

        .field-label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          color: #334155;
          margin-bottom: 6px;
        }

        .hint {
          font-weight: 400;
          color: #94a3b8;
        }

        .input,
        .textarea {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          background: #ffffff;
          color: #0f172a;
          font-size: 14px;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }

        .input {
          height: 42px;
          padding: 0 12px;
        }

        .textarea {
          min-height: 96px;
          padding: 10px 12px;
          resize: vertical;
          line-height: 1.5;
        }

        .input:focus,
        .textarea:focus {
          outline: none;
          border-color: #0f172a;
          box-shadow: 0 0 0 3px rgba(15, 23, 42, 0.07);
        }

        .dropzone {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 96px;
          padding: 16px;
          border: 1.5px dashed #cbd5e1;
          border-radius: 12px;
          background: #f8fafc;
          cursor: pointer;
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .dropzone:hover {
          border-color: #64748b;
          background: #f1f5f9;
        }

        .dropzone.has-file {
          border-style: solid;
          border-color: #059669;
          background: #ecfdf5;
        }

        .file-input {
          position: absolute;
          width: 1px;
          height: 1px;
          opacity: 0;
          overflow: hidden;
        }

        .file-placeholder {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 500;
          color: #475569;
        }

        .file-info {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          text-align: center;
        }

        .file-name {
          font-size: 14px;
          font-weight: 600;
          color: #065f46;
          word-break: break-word;
        }

        .file-size {
          font-size: 12px;
          color: #047857;
        }

        .alert-error {
          margin-bottom: 16px;
          padding: 12px 14px;
          border-radius: 10px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #b91c1c;
          font-size: 13px;
          line-height: 1.5;
        }

        .alert-success {
          margin-bottom: 16px;
          padding: 14px 16px;
          border-radius: 10px;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
          font-size: 13px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .success-sub {
          margin: 2px 0 0;
          font-size: 12px;
          color: #047857;
        }

        .success-link {
          font-size: 13px;
          font-weight: 600;
          color: #065f46;
          text-decoration: underline;
          text-underline-offset: 2px;
          white-space: nowrap;
        }

        .btn-upload {
          width: 100%;
          height: 46px;
          border: none;
          border-radius: 10px;
          background: #0f172a;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }

        .btn-upload:hover:not(:disabled) {
          background: #1e293b;
        }

        .btn-upload:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .channel-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 460px;
          overflow-y: auto;
        }

        .channel-row {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          text-align: left;
          cursor: pointer;
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .channel-row:hover {
          background: #f8fafc;
          border-color: #cbd5e1;
        }

        .channel-row.selected {
          background: #f1f5f9;
          border-color: #0f172a;
        }

        .avatar {
          width: 36px;
          height: 36px;
          border-radius: 999px;
          background: #0f172a;
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .channel-meta {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 1px;
        }

        .channel-name {
          font-size: 13px;
          font-weight: 600;
          color: #0f172a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .channel-email {
          font-size: 12px;
          color: #64748b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .empty-state {
          padding: 28px 16px;
          text-align: center;
          background: #f8fafc;
          border: 1px dashed #e2e8f0;
          border-radius: 10px;
        }

        .empty-title {
          font-size: 14px;
          font-weight: 600;
          color: #334155;
          margin: 0 0 6px;
        }

        .empty-sub {
          font-size: 12px;
          line-height: 1.5;
          color: #64748b;
          margin: 0;
        }

        @media (max-width: 860px) {
          .grid {
            grid-template-columns: 1fr;
          }

          .page-head {
            flex-direction: column;
            align-items: flex-start;
          }
        }

        @media (max-width: 560px) {
          .topbar-inner {
            padding: 12px 16px;
          }

          .divider,
          .section-label {
            display: none;
          }

          .dash-main {
            padding: 20px 16px 48px;
          }

          .panel {
            padding: 20px;
          }

          .page-title {
            font-size: 22px;
          }
        }
      `}</style>
    </div>
  );
}
