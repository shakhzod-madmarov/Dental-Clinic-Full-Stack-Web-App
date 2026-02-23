import express from "express";
import cors from "cors";
import path from "path";
import "dotenv/config";

import connectDB from "./config/mongodb.js";
import multer from "multer";

import adminRouter from "./routes/adminRoute.js";
import dentistRouter from "./routes/dentistRoute.js";
import userRouter from "./routes/userRoute.js";
import fileRouter from "./routes/fileRoute.js";
import publicRouter from "./routes/publicRoute.js";

import { autoMissAllDentists } from "./utils/autoMiss.js";
import { expireWalkIns } from "./utils/walkInExpire.js";
import { applySecurityMiddlewares } from "./middlewares/security.js";

const app = express();

app.set("query parser", "simple");

const ROOT = process.cwd();

applySecurityMiddlewares(app);

app.use(
  cors({
    origin: (origin, cb) => {
      const allowed = (process.env.CLIENT_ORIGINS || "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);

      if (!origin) return cb(null, true);

      if (process.env.NODE_ENV === "production" && !allowed.length) {
        return cb(null, false);
      }

      if (!allowed.length) return cb(null, true);

      return cb(null, allowed.includes(origin));
    },
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "atoken",
      "dtoken",
      "token",
      "x-screen-key",
    ],
  }),
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

const PUBLIC_UPLOADS_DIR = path.join(ROOT, "uploads", "public");
app.use(
  "/uploads",
  express.static(PUBLIC_UPLOADS_DIR, {
    index: false,
    maxAge: "30d",
    etag: true,
    immutable: true,
    dotfiles: "deny",
  }),
);

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "orzu-stoma-backend" });
});

app.use("/api/public", publicRouter); 
app.use("/api/files", fileRouter);
app.use("/api/admin", adminRouter);
app.use("/api/dentist", dentistRouter);
app.use("/api/user", userRouter);

app.use((_req, res) => {
  return res.status(404).json({ success: false, message: "Not found" });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ success: false, message: "Uploaded file is too large" });
    }
    return res.status(400).json({ success: false, message: err.message });
  }

  if (err) {
    console.error("Unhandled error:", err);
    const safeMsg =
      process.env.NODE_ENV === "production"
        ? "Server error"
        : err.message || "Server error";
    return res.status(500).json({ success: false, message: safeMsg });
  }
  next();
});

const port = process.env.PORT || 4000;

let jobRunning = false;
setInterval(async () => {
  if (jobRunning) return;
  jobRunning = true;
  try {
    await autoMissAllDentists();
    await expireWalkIns();
  } catch (e) {
    console.error("background jobs failed:", e?.message || e);
  } finally {
    jobRunning = false;
  }
}, 60 * 1000);

const start = async () => {
  try {
    await connectDB();
    app.listen(port, () => console.log("Server started on port", port));
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

start();
