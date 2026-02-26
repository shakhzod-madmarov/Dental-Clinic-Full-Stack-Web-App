import { sendContactEmail } from "../utils/mail.js";

export const postContactMessage = async (req, res) => {
  try {
    const { name, phone, email, message } = req.body;

    if (!name || !phone || !message) {
      return res.status(400).json({
        success: false,
        message: "Ism, telefon va xabar majburiy.",
      });
    }

    await sendContactEmail({
      name,
      phone,
      email,
      message,
    });

    return res.json({
      success: true,
      message: "Xabaringiz yuborildi — tez orada bog‘lanamiz.",
    });
  } catch (error) {
    console.error("Contact error:", error);

    return res.status(500).json({
      success: false,
      message: "Server xatoligi. Qayta urinib ko‘ring.",
    });
  }
};
