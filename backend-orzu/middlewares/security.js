import helmet from "helmet";
import rateLimit from "express-rate-limit";
import hpp from "hpp";
import compression from "compression";

export const applySecurityMiddlewares = (app) => {
  app.set("trust proxy", 1);

  app.disable("x-powered-by");

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.use(hpp());

  const sanitizeObject = (obj) => {
    if (!obj || typeof obj !== "object") return obj;

    for (const key of Object.keys(obj)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete obj[key];
        continue;
      }

      if (typeof obj[key] === "object") {
        sanitizeObject(obj[key]);
      }
    }

    return obj;
  };

  const mongoSanitizeMiddleware = (req, _res, next) => {
    if (req.body) sanitizeObject(req.body);
    if (req.params) sanitizeObject(req.params);
    if (req.query) sanitizeObject(req.query);
    next();
  };

  app.use(mongoSanitizeMiddleware);

  app.use(compression());

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 600,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: { success: false, message: "Juda ko'p so'rovlar. Keyinroq qayta urinib ko'ring." },
    }),
  );
};

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
      message: "Juda ko'p kirish urinishlari. Keyinroq qayta urinib ko'ring.",
    },
});
