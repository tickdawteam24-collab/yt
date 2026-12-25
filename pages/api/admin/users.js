// pages/api/admin/users.js
import { supabase } from "../../../lib/supabase";

export default async function handler(req, res) {
  const adminPass = req.headers["x-admin-password"];
  if (!process.env.ADMIN_PASSWORD || adminPass !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { data, error } = await supabase
    .from("users")
    .select("email, name")
    .order("email");

  if (error) return res.status(500).json({ error: error.message });
  res.status(200).json({ users: data });
}
