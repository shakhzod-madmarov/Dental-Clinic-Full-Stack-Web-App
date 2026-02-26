import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import { normalizePhone } from "../utils/phone.js";

const normalizeName = (v = "") =>
  String(v).trim().toLowerCase().replace(/\s+/g, " ");

const normalizeDate = (d) => {
  if (!d) return "";
  return String(d).slice(0, 10);
};

const levenshtein = (a = "", b = "") => {
  a = String(a);
  b = String(b);
  const lenA = a.length;
  const lenB = b.length;

  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp = new Array(lenB + 1);
  for (let j = 0; j <= lenB; j++) dp[j] = j;

  for (let i = 1; i <= lenA; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= lenB; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(
        dp[j] + 1, 
        dp[j - 1] + 1, 
        prev + cost, 
      );
      prev = temp;
    }
  }
  return dp[lenB];
};

const normalizeUzName = (input = "") => {
  if (!input) return "";

  let s = String(input).toLowerCase();

  s = s.replace(/дж/g, "j");

  s = s.replace(/[`´‘’ʼ']/g, "");

  const map = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ё: "yo",
    ж: "j",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "x",
    ц: "s",
    ч: "ch",
    ш: "sh",
    щ: "sh",
    ъ: "",
    ы: "i",
    ь: "",
    э: "e",
    ю: "yu",
    я: "ya",
    қ: "q",
    ғ: "g",
    ў: "o",
    ҳ: "h",
    ң: "ng",
    ӣ: "i",
    ӯ: "u",
  };

  let out = "";
  for (const ch of s) {
    if (map[ch] !== undefined) {
      out += map[ch];
    } else if (/[a-z0-9]/.test(ch)) {
      out += ch;
    } else if (/\s/.test(ch)) {
      out += " ";
    } 
  }

  return out.replace(/\s+/g, " ").trim().replace(/\s/g, "");
};

export const claimAccountByIdAndDob = async (req, res) => {
  try {
    const { patientId, name, phone, DOB, password } = req.body || {};

    if (!DOB || !password) {
      return res.json({
        success: false,
        message: "Tug‘ilgan sana va parol majburiy",
      });
    }

    if (String(password).length < 6) {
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

      if (name && String(name).trim()) {
        user.name = String(name).trim();
      }

      if (phone) {
        const np = normalizePhone(phone);
        if (np) user.phone = np;
      }

      user.password = await bcrypt.hash(String(password), 10);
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

    if (!user) {
      return res.json({ success: false, message: "Bemor topilmadi" });
    }

    if (!user.needsPasswordSet) {
      return res.json({
        success: false,
        message: "Akkaunt allaqachon faollashtirilgan",
      });
    }

    if (normalizeDate(user.DOB) !== normalizeDate(DOB)) {
      return res.json({
        success: false,
        message: "Tug‘ilgan sana noto‘g‘ri",
      });
    }

    const userNameSimple = normalizeName(user.name);
    const userNameCanonical = normalizeUzName(user.name);

    const inputNameSimple = normalizeName(name);
    const inputNameCanonical = normalizeUzName(name);

    const simpleMatch = userNameSimple === inputNameSimple;

    let canonicalMatch = false;
    if (userNameCanonical && inputNameCanonical) {
      const dist = levenshtein(userNameCanonical, inputNameCanonical);
      canonicalMatch = dist <= 2; 
    }

    if (!simpleMatch && !canonicalMatch) {
      return res.json({
        success: false,
        message: "Ism mos kelmadi",
      });
    }

    user.name = String(name).trim();
    user.phone = normalizedPhone;

    user.password = await bcrypt.hash(String(password), 10);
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
