import multer from "multer";
import path from "path";
import crypto from "crypto";
import { ensureDir } from "../utils/files.js";

const ROOT = process.cwd();
const UPLOADS_DIR = path.join(ROOT, "uploads");
const TMP_DIR = path.join(UPLOADS_DIR, "tmp");
const AVATARS_TMP_DIR = path.join(TMP_DIR, "avatars");
const AVATARS_DENTISTS_TMP = path.join(AVATARS_TMP_DIR, "dentists");
const AVATARS_PATIENTS_TMP = path.join(AVATARS_TMP_DIR, "patients");
const XRAY_TMP_DIR = path.join(TMP_DIR, "xrays");

for (const dir of [
  UPLOADS_DIR,
  TMP_DIR,
  AVATARS_TMP_DIR,
  AVATARS_DENTISTS_TMP,
  AVATARS_PATIENTS_TMP,
  XRAY_TMP_DIR,
]) {
  ensureDir(dir);
}

const randomName = () => crypto.randomBytes(12).toString("hex");

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

const imageOnlyFilter = (_req, file, cb) => {
  const type = String(file.mimetype || "").toLowerCase();
  if (!ALLOWED.has(type)) {
    return cb(new Error("Only JPG/PNG/WEBP images are allowed"), false);
  }
  cb(null, true);
};

const makeDiskStorage = (baseDir) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDir(baseDir);
      cb(null, baseDir);
    },
    filename: (_req, _file, cb) => {
      cb(null, `${randomName()}.upload`);
    },
  });

export const uploadDentistAvatar = multer({
  storage: makeDiskStorage(AVATARS_DENTISTS_TMP),
  fileFilter: imageOnlyFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, 
});

export const uploadPatientAvatar = multer({
  storage: makeDiskStorage(AVATARS_PATIENTS_TMP),
  fileFilter: imageOnlyFilter,
  limits: { fileSize: 20 * 1024 * 1024 },
});

export const uploadXrays = multer({
  storage: makeDiskStorage(XRAY_TMP_DIR),
  fileFilter: imageOnlyFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
}).array("xrays", 10);
