import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import {normalizePhone } from "../utils/phone.js";

const normalizeName = (v = "") =>
  String(v).trim().toLowerCase().replace(/\s+/g, " ");

const normalizeDate = (d) => {
  if (!d) return "";
  return String(d).slice(0, 10);
};

export const claimAccountByIdAndDob = async (req, res) => {
  try {
    const { patientId, name, phone, DOB, password } = req.body;

    if (!DOB || !password) {
      return res.json({
        success: false,
        message: "Tug‘ilgan sana va parol majburiy",
      });
    }

    if (password.length < 6) {
      return res.json({
        success: false,
        message: "Parol kamida 6 ta belgidan iborat bo‘lishi kerak",
      });
    }

    if (patientId) {
      const user = await userModel.findOne({
        patientId: String(patientId).trim().toUpperCase(),
      });

      if (!user)
        return res.json({ success: false, message: "Bemor topilmadi" });

      if (!user.needsPasswordSet)
        return res.json({
          success: false,
          message: "Akkaunt allaqachon faollashtirilgan",
        });

      if (normalizeDate(user.DOB) !== normalizeDate(DOB))
        return res.json({
          success: false,
          message: "Tug‘ilgan sana noto‘g‘ri",
        });

      user.password = await bcrypt.hash(password, 10);
      user.needsPasswordSet = false;
      user.isActivated = true;
      await user.save();

      return res.json({
        success: true,
        message: "Akkaunt muvaffaqiyatli faollashtirildi",
      });
    }

    if (!name || !phone) {
      return res.json({
        success: false,
        message: "Ism, telefon raqam, tug‘ilgan sana va parol majburiy",
      });
    }

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return res.json({
        success: false,
        message: "Telefon raqam noto‘g‘ri formatda",
      });
    }

    const user = await userModel.findOne({ phone: normalizedPhone });

    if (!user) return res.json({ success: false, message: "Bemor topilmadi" });

    if (!user.needsPasswordSet)
      return res.json({
        success: false,
        message: "Akkaunt allaqachon faollashtirilgan",
      });

    if (normalizeDate(user.DOB) !== normalizeDate(DOB))
      return res.json({
        success: false,
        message: "Tug‘ilgan sana noto‘g‘ri",
      });

    if (normalizeName(user.name) !== normalizeName(name))
      return res.json({
        success: false,
        message: "Ism mos kelmadi",
      });

    user.password = await bcrypt.hash(password, 10);
    user.needsPasswordSet = false;
    user.isActivated = true;
    await user.save();

    return res.json({
      success: true,
      message: "Akkaunt muvaffaqiyatli faollashtirildi",
    });
  } catch (e) {
    return res.json({ success: false, message: e.message });
  }
};
