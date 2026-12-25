// pages/api/admin/upload.js
import { supabase } from "../../../lib/supabase";
import { google } from "googleapis";
import formidable from "formidable";
import fs from "fs";

export const config = {
  api: { bodyParser: false },
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  // Admin password check
  const adminPass = req.headers["x-admin-password"];
  if (!process.env.ADMIN_PASSWORD || adminPass !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const form = formidable({ maxFileSize: 256 * 1024 * 1024 });
  const [fields, files] = await form.parse(req);

  const userEmail = fields.email?.[0];
  const title = fields.title?.[0] || "My Video";
  const description = fields.description?.[0] || "";
  const privacyStatus = fields.privacy?.[0] || "private";
  const videoFile = files.video?.[0];

  if (!userEmail || !videoFile) {
    return res.status(400).json({ error: "Email এবং video file দাও" });
  }

  // Supabase থেকে user এর token নাও
  const { data: userData, error } = await supabase
    .from("users")
    .select("access_token, refresh_token")
    .eq("email", userEmail)
    .single();

  if (error || !userData) {
    return res.status(404).json({ error: "User পাওয়া যায়নি বা permission দেয়নি" });
  }

  // User এর token দিয়ে YouTube upload
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  oauth2Client.setCredentials({
    access_token: userData.access_token,
    refresh_token: userData.refresh_token,
  });

  // Token refresh হলে Supabase update করো
  oauth2Client.on("tokens", async (tokens) => {
    if (tokens.access_token) {
      await supabase
        .from("users")
        .update({ access_token: tokens.access_token })
        .eq("email", userEmail);
    }
  });

  const youtube = google.youtube({ version: "v3", auth: oauth2Client });

  try {
    const response = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: { title, description },
        status: { privacyStatus },
      },
      media: {
        body: fs.createReadStream(videoFile.filepath),
      },
    });

    res.status(200).json({
      success: true,
      videoId: response.data.id,
      videoUrl: `https://youtube.com/watch?v=${response.data.id}`,
    });
  } catch (err) {
    console.error("YouTube upload error:", err.message);
    res.status(500).json({ error: err.message });
  }
}
