// pages/api/admin/upload.js
import crypto from "crypto";
import fs from "fs";
import formidable from "formidable";
import { google } from "googleapis";
import { supabase } from "../../../lib/supabase";

const ALLOWED_PRIVACY = new Set(["private", "unlisted", "public"]);

export const config = {
  api: { bodyParser: false },
};

function isAuthorized(providedPassword) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof providedPassword !== "string") return false;
  const a = Buffer.from(providedPassword);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getFormParser(options) {
  const factory =
    typeof formidable === "function"
      ? formidable
      : formidable?.formidable || formidable?.default;
  return factory(options);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Admin password check
  if (!isAuthorized(req.headers["x-admin-password"])) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  let tempFilePath = null;

  try {
    const form = getFormParser({ maxFileSize: 256 * 1024 * 1024 });
    const [fields, files] = await form.parse(req);

    const userEmail = fields.email?.[0]?.trim();
    const title = fields.title?.[0]?.trim() || "My Video";
    const description = fields.description?.[0] || "";
    const rawPrivacy = fields.privacy?.[0];
    const privacyStatus = ALLOWED_PRIVACY.has(rawPrivacy)
      ? rawPrivacy
      : "private";
    const videoFile = files.video?.[0];

    if (!userEmail || !videoFile) {
      return res
        .status(400)
        .json({ error: "Please provide both a target channel and video file." });
    }

    tempFilePath = videoFile.filepath;

    // Supabase থেকে user এর token নাও
    const { data: userData, error } = await supabase
      .from("users")
      .select("access_token, refresh_token")
      .eq("email", userEmail)
      .single();

    if (error || !userData) {
      return res
        .status(404)
        .json({ error: "User not found or has not granted permission." });
    }

    // User এর token দিয়ে YouTube upload
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    oauth2Client.setCredentials({
      access_token: userData.access_token || undefined,
      refresh_token: userData.refresh_token || undefined,
    });

    if (userData.refresh_token) {
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        if (credentials?.access_token) {
          oauth2Client.setCredentials({
            ...credentials,
            refresh_token: credentials.refresh_token || userData.refresh_token,
          });
          await supabase
            .from("users")
            .update({ access_token: credentials.access_token })
            .eq("email", userEmail);
        }
      } catch (refreshErr) {
        console.warn("Token refresh warning:", refreshErr?.message);
      }
    }

    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    const response = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: { title, description },
        status: { privacyStatus },
      },
      media: {
        mimeType: videoFile.mimetype || "video/mp4",
        body: fs.createReadStream(videoFile.filepath),
      },
    });

    return res.status(200).json({
      success: true,
      videoId: response.data.id,
      videoUrl: `https://youtube.com/watch?v=${response.data.id}`,
    });
  } catch (err) {
    console.error("YouTube upload error:", err?.message || err);
    const statusCode =
      err?.code === 1009 || err?.httpCode === 413 ? 413 : 500;
    return res
      .status(statusCode)
      .json({ error: err?.message || "Upload failed on the server." });
  } finally {
    if (tempFilePath) {
      fs.promises.unlink(tempFilePath).catch(() => {});
    }
  }
}
