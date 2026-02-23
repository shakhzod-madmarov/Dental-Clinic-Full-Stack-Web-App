import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const UPLOADS_DIR = path.join(ROOT, "uploads");
const PUBLIC_DIR = path.join(UPLOADS_DIR, "public");

export const ensureDir = (dir) => {
  if (!dir) return;
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

export const moveFile = (fromPath, toPath) => {
  if (!fromPath || !toPath) return;
  ensureDir(path.dirname(toPath));
  fs.renameSync(fromPath, toPath);
};

export const safeRelPath = (absPath) => {
  if (!absPath) return "";
  const rel = path.relative(ROOT, absPath);
  return rel.replace(/\\/g, "/");
};

export const slugify = (str = "") =>
  String(str)
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "file";

export const deletePublicFileByUrl = (urlPath) => {
  try {
    if (!urlPath) return;

    const m = String(urlPath).match(/^\/?uploads\/(.+)$/);
    if (!m) return;

    const rel = m[1]; 
    const abs = path.join(PUBLIC_DIR, rel);

    if (fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
  } catch (e) {
    console.error("deletePublicFileByUrl error:", e.message);
  }
};
