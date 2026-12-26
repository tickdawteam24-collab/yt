// pages/api/admin/upload-session.js
import crypto from "crypto";
import { google } from "googleapis";
import { supabase } from "../../../lib/supabase";

const ALLOWED_PRIVACY = new Set(["private", "unlisted", "public"]);
const MAX_FILE_SIZE = 256 * 1024 * 1024; // 256 MB

function isAuthorized(providedPassword) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof providedPassword !== "string") return false;
  const a = Buffer.from(providedPassword);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function resolveRequestOrigin(req) {
  const rawOrigin = req.headers.origin;
  if (typeof rawOrigin === "string" && /^https?:\/\//i.test(rawOrigin)) {
    return rawOrigin;
  }
  const referer = req.headers.referer;
  if (typeof referer === "string") {
    try {
      return new URL(referer).origin;
    } catch {
      // ignore invalid referer
    }
  }
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (typeof host === "string" && host.length > 0) {
    const protoHeader = req.headers["x-forwarded-proto"];
    const proto =
      typeof protoHeader === "string"
        ? protoHeader.split(",")[0].trim()
        : host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https";
    return `${proto}://${host}`;
  }
  return "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isAuthorized(req.headers["x-admin-password"])) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(500).json({
      error: "Server is missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET.",
    });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const userEmail = typeof body.email === "string" ? body.email.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description : "";
  const privacyStatus = ALLOWED_PRIVACY.has(body.privacy)
    ? body.privacy
    : "private";
  const fileSize = Number(body.fileSize);
  const rawContentType =
    typeof body.contentType === "string" ? body.contentType.trim() : "";
  const contentType = rawContentType.startsWith("video/")
    ? rawContentType
    : "video/mp4";

  if (!userEmail || !title) {
    return res
      .status(400)
      .json({ error: "Please select a channel and enter a video title." });
  }

  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    return res.status(400).json({ error: "Invalid video file size." });
  }

  if (fileSize > MAX_FILE_SIZE) {
    return res
      .status(413)
      .json({ error: "Video file exceeds the 256 MB limit." });
  }

  try {
    const { data: userData, error: dbError } = await supabase
      .from("users")
      .select("access_token, refresh_token")
      .eq("email", userEmail)
      .single();

    if (dbError || !userData) {
      return res
        .status(404)
        .json({ error: "Selected channel was not found or has no tokens." });
    }

    if (!userData.access_token && !userData.refresh_token) {
      return res.status(400).json({
        error:
          "This channel has no valid Google authorization. Please ask the user to sign in again.",
      });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    oauth2Client.setCredentials({
      access_token: userData.access_token || undefined,
      refresh_token: userData.refresh_token || undefined,
    });

    let accessToken = userData.access_token;
    let refreshedTokens = null;

    if (userData.refresh_token) {
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        if (credentials?.access_token) {
          accessToken = credentials.access_token;
          refreshedTokens = { access_token: credentials.access_token };
          if (credentials.refresh_token) {
            refreshedTokens.refresh_token = credentials.refresh_token;
          }
        }
      } catch (refreshErr) {
        console.warn("Token refresh warning:", refreshErr?.message);
        if (!accessToken) {
          return res.status(401).json({
            error:
              "Channel authorization expired or was revoked. Please ask the user to reconnect.",
          });
        }
      }
    }

    if (refreshedTokens) {
      await supabase
        .from("users")
        .update(refreshedTokens)
        .eq("email", userEmail);
    }

    const initHeaders = {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Length": String(Math.floor(fileSize)),
      "X-Upload-Content-Type": contentType,
    };

    const origin = resolveRequestOrigin(req);
    if (origin) {
      initHeaders.Origin = origin;
    }

    const initRes = await fetch(
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
      {
        method: "POST",
        headers: initHeaders,
        body: JSON.stringify({
          snippet: { title, description },
          status: { privacyStatus },
        }),
      }
    );

    if (!initRes.ok) {
      const errText = await initRes.text().catch(() => "");
      let message = `YouTube rejected upload init (${initRes.status}).`;
      try {
        const parsed = JSON.parse(errText);
        if (parsed?.error?.message) message = parsed.error.message;
      } catch {
        if (errText) message = errText.slice(0, 300);
      }
      return res.status(initRes.status >= 400 && initRes.status < 600 ? initRes.status : 502).json({
        error: message,
      });
    }

    const uploadUrl = initRes.headers.get("location");
    if (!uploadUrl || !uploadUrl.startsWith("https://www.googleapis.com/")) {
      return res.status(502).json({
        error: "YouTube did not return a valid resumable upload URL.",
      });
    }

    return res.status(200).json({ uploadUrl });
  } catch (err) {
    console.error("Upload session error:", err?.message || err);
    return res.status(500).json({
      error: err?.message || "Failed to initialize YouTube upload session.",
    });
  }
}
