import jwt from "jsonwebtoken";

const authDentist = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const bearer = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

    const token = bearer || req.headers.dtoken || null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Dentist token topilmadi (Vakolatli emas)",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.dentistId) {
      return res
        .status(403)
        .json({ success: false, message: "Noto‘g‘ri token" });
    }

    req.dentistId = decoded.dentistId;
    next();
  } catch (error) {
    console.error("authDentist error:", error);
    return res.status(401).json({
      success: false,
      message: "Token yaroqsiz yoki muddati tugagan",
    });
  }
};

export default authDentist;
