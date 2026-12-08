import { NextResponse } from "next/server";
import { api, authed, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const ALLOWED = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" };
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

/** POST multipart/form-data: upload file (logo, bukti transfer, hasil VB). */
export const POST = api(async (req) => {
  const user = await authed();
  const form = await req.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") return bad("File tidak ditemukan");
  if (file.size > MAX_SIZE) return bad("Ukuran file maksimal 5 MB");
  const ext = ALLOWED[file.type];
  if (!ext) return bad("Tipe file tidak diizinkan. Gunakan PNG, JPG, WEBP, atau PDF.");

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const rand = crypto.randomBytes(8).toString("hex");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 60);
  const filename = `${Date.now()}-${rand}-${safeName}`;
  const buf = Buffer.from(await file.arrayBuffer());

  // Validasi magic bytes dasar
  const isPng = buf[0] === 0x89 && buf[1] === 0x50;
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
  const isPdf = buf.slice(0, 4).toString() === "%PDF";
  if (ext !== "pdf" && !isPng && !isJpg) return bad("Isi file bukan gambar yang valid");
  if (ext === "pdf" && !isPdf) return bad("Isi file bukan PDF yang valid");

  await fs.writeFile(path.join(UPLOAD_DIR, filename), buf);
  await logActivity(user.id, "UPLOAD_FILE", "file", null, { filename });
  return ok({ url: "/uploads/" + filename, name: safeName });
});
