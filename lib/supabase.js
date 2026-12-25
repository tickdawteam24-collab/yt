// lib/supabase.js
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecret = process.env.SUPABASE_SECRET_KEY;

function createInMemorySupabase() {
  const tables = new Map();
  const getTable = (name) => {
    if (!tables.has(name)) tables.set(name, new Map());
    return tables.get(name);
  };

  return {
    from(tableName) {
      const table = getTable(tableName);
      return {
        select(columns = "*") {
          const cols =
            columns === "*"
              ? null
              : columns.split(",").map((c) => c.trim());
          const pick = (row) => {
            if (!cols) return { ...row };
            const out = {};
            for (const c of cols) out[c] = row[c];
            return out;
          };
          return {
            async order(column) {
              const rows = Array.from(table.values())
                .map(pick)
                .sort((a, b) =>
                  String(a[column] ?? "").localeCompare(String(b[column] ?? ""))
                );
              return { data: rows, error: null };
            },
            eq(column, value) {
              return {
                async single() {
                  const found = Array.from(table.values()).find(
                    (row) => row[column] === value
                  );
                  if (!found) {
                    return { data: null, error: { message: "Not found" } };
                  }
                  return { data: pick(found), error: null };
                },
              };
            },
          };
        },
        async upsert(record, options = {}) {
          const keyField = options.onConflict || "email";
          const key = record[keyField];
          if (key !== undefined) {
            const existing = table.get(key) || {};
            table.set(key, { ...existing, ...record });
          }
          return { data: record, error: null };
        },
        update(patch) {
          return {
            async eq(column, value) {
              for (const [k, row] of table.entries()) {
                if (row[column] === value) {
                  table.set(k, { ...row, ...patch });
                }
              }
              return { data: null, error: null };
            },
          };
        },
      };
    },
  };
}

let supabase;
if (supabaseUrl && supabaseSecret) {
  // Server-side only (secret key দিয়ে — full access)
  supabase = createClient(supabaseUrl, supabaseSecret);
} else {
  console.warn(
    "[AI Studio] SUPABASE_URL or SUPABASE_SECRET_KEY not set — using in-memory Supabase stub"
  );
  supabase = createInMemorySupabase();
}

export { supabase };
