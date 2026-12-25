// pages/admin/index.js
import { useState, useEffect } from "react";

export default function AdminPanel() {
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [privacy, setPrivacy] = useState("private");
  const [videoFile, setVideoFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    const res = await fetch("/api/admin/users", {
      headers: { "x-admin-password": password },
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
      setLoggedIn(true);
      setError("");
    } else {
      setError("Password ভুল!");
    }
  };

  const handleUpload = async () => {
    if (!selectedEmail || !videoFile || !title) {
      setError("User, title এবং video file দাও");
      return;
    }
    setError("");
    setUploading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("email", selectedEmail);
    formData.append("video", videoFile);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("privacy", privacy);

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "x-admin-password": password },
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setResult(data);
        setTitle("");
        setDescription("");
        setVideoFile(null);
        setSelectedEmail("");
      } else {
        setError(data.error || "Upload ব্যর্থ");
      }
    } catch (e) {
      setError("Network error");
    } finally {
      setUploading(false);
    }
  };

  if (!loggedIn) return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>🔐 Admin Panel</h1>
        <p style={styles.sub}>শুধু admin এর জন্য</p>
        <input
          type="password"
          style={styles.input}
          placeholder="Admin password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleLogin()}
        />
        {error && <p style={styles.error}>{error}</p>}
        <button style={styles.btn} onClick={handleLogin}>Login</button>
      </div>
    </div>
  );

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>🎬 Admin — Video Upload</h1>
        <p style={styles.sub}>{users.length} জন user permission দিয়েছে</p>

        <label style={styles.label}>কোন user এর channel এ upload করবে?</label>
        <select style={styles.input} value={selectedEmail} onChange={e => setSelectedEmail(e.target.value)}>
          <option value="">-- User select করো --</option>
          {users.map(u => (
            <option key={u.email} value={u.email}>
              {u.name} ({u.email})
            </option>
          ))}
        </select>

        <label style={styles.label}>Video Title *</label>
        <input style={styles.input} value={title} onChange={e => setTitle(e.target.value)} placeholder="Video title" />

        <label style={styles.label}>Description</label>
        <textarea style={{ ...styles.input, height: 80, resize: "vertical" }} value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional" />

        <label style={styles.label}>Privacy</label>
        <select style={styles.input} value={privacy} onChange={e => setPrivacy(e.target.value)}>
          <option value="private">🔒 Private</option>
          <option value="unlisted">🔗 Unlisted</option>
          <option value="public">🌐 Public</option>
        </select>

        <label style={styles.label}>Video File * (max 256MB)</label>
        <input type="file" accept="video/*" onChange={e => setVideoFile(e.target.files[0])} />
        {videoFile && <p style={{ fontSize: 13, color: "#4CAF50", margin: "4px 0" }}>✅ {videoFile.name}</p>}

        {error && <p style={styles.error}>❌ {error}</p>}

        {result && (
          <div style={styles.successBox}>
            <p style={{ fontWeight: 600, margin: "0 0 8px" }}>✅ Upload সফল!</p>
            <a href={result.videoUrl} target="_blank" rel="noreferrer" style={{ color: "#2196F3", fontSize: 14 }}>
              YouTube এ দেখো →
            </a>
          </div>
        )}

        <button style={{ ...styles.btn, opacity: uploading ? 0.7 : 1, marginTop: 20 }} onClick={handleUpload} disabled={uploading}>
          {uploading ? "⏳ Uploading..." : "▶ YouTube এ Upload করো"}
        </button>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#1a1a2e", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "sans-serif", padding: 16 },
  card: { background: "#16213e", borderRadius: 16, padding: "36px 40px", maxWidth: 500, width: "100%", color: "#fff" },
  title: { fontSize: 24, fontWeight: 700, margin: "0 0 8px" },
  sub: { color: "#aaa", fontSize: 14, margin: "0 0 24px" },
  label: { fontSize: 13, fontWeight: 600, color: "#ccc", display: "block", marginTop: 14, marginBottom: 4 },
  input: { width: "100%", padding: "10px 14px", background: "#0f3460", border: "1px solid #333", borderRadius: 8, fontSize: 15, color: "#fff", boxSizing: "border-box" },
  error: { color: "#ff6b6b", fontSize: 14, margin: "8px 0 0" },
  successBox: { background: "#1b4332", border: "1px solid #2d6a4f", borderRadius: 10, padding: "16px 20px", marginTop: 12 },
  btn: { width: "100%", padding: "13px", background: "#e94560", color: "#fff", border: "none", borderRadius: 10, fontSize: 16, fontWeight: 600, cursor: "pointer" },
};
