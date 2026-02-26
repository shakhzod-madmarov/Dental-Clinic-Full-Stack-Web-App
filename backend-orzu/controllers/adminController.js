import mongoose from "mongoose";
import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import dentistModel from "../models/dentistModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import treatmentModel from "../models/treatmentModel.js";
import userModel from "../models/userModel.js";
import { releaseLocksByAppointment } from "../utils/schedule.js";
import { setBusy } from "../utils/liveDentistStatus.js";

import path from "path";
import {
  moveFile,
  ensureDir,
  slugify,
  deletePublicFileByUrl,
} from "../utils/files.js";
import { sanitizeAndReencodeImage } from "../utils/sanitizeImage.js";
import { normalizeDigits, normalizePhone } from "../utils/phone.js";
import { buildNowSlot } from "../utils/date.js";

const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const paymentStatusFrom = (amount, paid) => {
  if (amount <= 0) return "UNPAID";
  if (paid >= amount) return "PAID";
  if (paid > 0) return "PARTIAL";
  return "UNPAID";
};

const applyPaymentToTreatment = (treatment, extraAmount, meta = {}) => {
  const extra = Math.max(0, toNum(extraAmount));
  if (extra <= 0) return { added: 0 };

  const amount = Math.max(0, toNum(treatment.amount));
  const paid = Math.max(0, toNum(treatment.paidAmount));
  const debt = Math.max(0, amount - paid);
  const add = Math.min(extra, debt);

  if (add <= 0) return { added: 0 };

  const paidAt = meta.paidAt instanceof Date ? meta.paidAt : new Date();

  treatment.payments = Array.isArray(treatment.payments)
    ? treatment.payments
    : [];
  treatment.payments.push({
    amount: add,
    paidAt,
    method: meta.method || "CASH",
    source: meta.source || "ADMIN_CONFIRM",
    note: meta.note || "",
  });

  treatment.lastPaidAt = paidAt;
  treatment.paidAmount = Math.min(amount, paid + add);
  treatment.paymentStatus = paymentStatusFrom(amount, treatment.paidAmount);

  return { added: add };
};

export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = jwt.sign(
        { role: "admin", id: "admin" },
        process.env.JWT_SECRET,
        {
          expiresIn: "7d",
        },
      );

      return res.json({ success: true, token });
    }

    return res.json({ success: false, message: "Noto'g'ri ma'lumotlar" });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const addDentist = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      speciality,
      degree,
      experience,
      about,
      gender,
      available,
    } = req.body;

    if (!name || !email || !password || !phone) {
      return res.json({
        success: false,
        message: "Ism, email, parol va telefon majburiy",
      });
    }

    if (!validator.isEmail(String(email))) {
      return res.json({ success: false, message: "Email noto'g'ri" });
    }

    const emailTrimmed = String(email).trim().toLowerCase();
    const phoneTrimmed = String(phone).trim();

    const exists = await dentistModel.findOne({
      $or: [{ email: emailTrimmed }, { phone: phoneTrimmed }],
    });
    if (exists) {
      return res.json({
        success: false,
        message: "Bu email yoki telefon bilan stomatolog allaqachon mavjud",
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    let specialityArr = [];

    if (typeof speciality === "string" && speciality.trim()) {
      try {
        specialityArr = JSON.parse(speciality);
      } catch {
        specialityArr = [];
      }
    } else if (Array.isArray(speciality)) {
      specialityArr = speciality;
    }

    const dentist = await dentistModel.create({
      name: String(name).trim(),
      email: emailTrimmed,
      phone: phoneTrimmed,
      password: hashedPassword,
      image: "",
      speciality: specialityArr,
      degree: degree ? String(degree) : "",
      experience: Number(experience) || 0,
      about: about ? String(about) : "",
      gender: gender === "female" ? "female" : "male",
      available: available === "true" || available === true,
      date: Date.now(),
    });

    if (req.file) {
      const slug = slugify(dentist.name);
      const dentistIdPart = dentist.dentistId || String(dentist._id);
      const fileName = `dentist_${dentistIdPart}_${slug}.jpg`;
      const targetDir = path.join(
        process.cwd(),
        "uploads",
        "public",
        "dentists",
      );
      ensureDir(targetDir);
      const absPath = path.join(targetDir, fileName);

      await sanitizeAndReencodeImage(req.file.path, absPath);

      dentist.image = `/uploads/dentists/${fileName}`;
      await dentist.save();
    }

    return res.json({
      success: true,
      message: "Stomatolog muvaffaqiyatli qo'shildi",
      dentist,
    });
  } catch (error) {
    console.error("addDentist error:", error);
    return res.json({ success: false, message: error.message });
  }
};

export const allDentists = async (req, res) => {
  try {
    const dentists = await dentistModel.find().select("-password");
    return res.json({ success: true, dentists });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const changeDentistAvailability = async (req, res) => {
  try {
    const { dentistId } = req.body;

    const dent = await dentistModel.findById(dentistId);
    if (!dent) {
      return res.json({ success: false, message: "Stomatolog topilmadi" });
    }

    dent.available = !dent.available;
    await dent.save();

    return res.json({ success: true, message: "Holat yangilandi" });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const adminGetAllAppointments = async (req, res) => {
  try {
    const apps = await appointmentModel
      .find({})
      .populate("userId", "name phone patientId")
      .populate("dentistID", "name image")
      .sort({ date: -1 })
      .lean();

    const appointmentIds = apps.map((a) => a._id);

    const treatments = await treatmentModel
      .find({ appointmentId: { $in: appointmentIds } })
      .select(
        "appointmentId amount paidAmount paymentStatus payments lastPaidAt",
      )
      .lean();

    const treatmentMap = new Map();
    for (const t of treatments) {
      const amount = Math.max(0, Number(t.amount || 0));
      const paidAmount = Math.max(0, Number(t.paidAmount || 0));
      const debt = Math.max(0, amount - paidAmount);

      const lastPaidAt =
        t.lastPaidAt ||
        (Array.isArray(t.payments) && t.payments.length
          ? t.payments[t.payments.length - 1]?.paidAt
          : null);

      treatmentMap.set(String(t.appointmentId), {
        amount,
        paidAmount,
        debt,
        paymentStatus:
          t.paymentStatus ||
          (paidAmount >= amount
            ? "PAID"
            : paidAmount > 0
              ? "PARTIAL"
              : "UNPAID"),
        lastPaidAt,
      });
    }

    const mapped = apps.map((a) => {
      const fin = treatmentMap.get(String(a._id)) || a.financial || null;

      return {
        _id: a._id,
        slotDate: a.slotDate,
        slotTime: a.slotTime,
        date: a.date,
        status: a.status,
        cancelled: Boolean(a.cancelled),
        isWalkIn: a.isWalkIn,
        userData: a.userId
          ? {
              name: a.userId.name,
              phone: a.userId.phone,
              patientId: a.userId.patientId,
            }
          : null,

        dentistData: a.dentistID
          ? {
              name: a.dentistID.name,
              image: a.dentistID.image,
            }
          : null,

        financial: fin,
      };
    });

    return res.json({ success: true, appointments: mapped });
  } catch (error) {
    console.error("adminGetAllAppointments error:", error);
    return res.json({ success: false, message: error.message });
  }
};

const parseSpeciality = (speciality) => {
  if (typeof speciality === "string" && speciality.trim()) {
    try {
      const arr = JSON.parse(speciality);
      return Array.isArray(arr) ? arr.filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(speciality) ? speciality.filter(Boolean) : [];
};

export const adminUpdateDentist = async (req, res) => {
  try {
    const { id } = req.params;

    let { name, phone, email, gender, degree, experience, speciality, about } =
      req.body;

    const dentist = await dentistModel.findById(id);
    if (!dentist)
      return res.json({ success: false, message: "Stomatolog topilmadi" });

    name = String(name || "").trim();
    email = String(email || "")
      .trim()
      .toLowerCase();
    phone = String(phone || "").trim();

    if (name.length < 3)
      return res.json({ success: false, message: "Ism noto‘g‘ri" });
    if (!validator.isEmail(email))
      return res.json({ success: false, message: "Email noto‘g‘ri" });

    const phoneDigits = normalizeDigits(phone);
    let normalizedPhone = phoneDigits;
    if (normalizedPhone.startsWith("998"))
      normalizedPhone = "+" + normalizedPhone;
    else if (normalizedPhone.length === 9)
      normalizedPhone = "+998" + normalizedPhone;
    else if (normalizedPhone.startsWith("0") && normalizedPhone.length >= 10) {
      normalizedPhone = "+998" + normalizedPhone.slice(-9);
    } else if (normalizedPhone.startsWith("+998")) {
    } else if (!normalizedPhone.startsWith("+998")) {
      normalizedPhone = phone;
    }

    const finalDigits = normalizeDigits(normalizedPhone);
    if (!(finalDigits.length === 12 && finalDigits.startsWith("998"))) {
      return res.json({ success: false, message: "Telefon noto‘g‘ri" });
    }
    normalizedPhone = "+998" + finalDigits.slice(3); 

    const exp = Number(experience);
    if (!Number.isFinite(exp) || exp < 0 || exp > 50)
      return res.json({ success: false, message: "Tajriba noto‘g‘ri" });

    const specialityArr = parseSpeciality(speciality);
    if (!specialityArr.length)
      return res.json({ success: false, message: "Mutaxassislik tanlanmagan" });

    degree = String(degree || "").trim();
    if (!degree)
      return res.json({ success: false, message: "Daraja majburiy" });

    about = String(about || "").trim();
    if (about.length < 10)
      return res.json({
        success: false,
        message: "Haqida kamida 10 ta belgi bo‘lsin",
      });
    
    const others = await dentistModel
      .find({ _id: { $ne: id } })
      .select("email phone")
      .lean();

    const phoneDup = others.some(
      (d) => normalizeDigits(d.phone) === normalizeDigits(normalizedPhone),
    );
    if (phoneDup)
      return res.json({
        success: false,
        message: "Bu telefon allaqachon mavjud",
      });

    const emailDup = others.some(
      (d) => String(d.email || "").toLowerCase() === email,
    );
    if (emailDup)
      return res.json({
        success: false,
        message: "Bu email allaqachon mavjud",
      });

      if (req.file) {
      if (dentist.image) {
        deletePublicFileByUrl(dentist.image);
      }

      const ext =
        path.extname(req.file.originalname || "") ||
        path.extname(req.file.filename || "") ||
        ".jpg";

      const slug = slugify(name?.trim() || dentist.name);
      const dentistIdPart = dentist.dentistId || String(dentist._id);
      const fileName = `dentist_${dentistIdPart}_${slug}${ext}`;

      const targetDir = path.join(
        process.cwd(),
        "uploads",
        "public",
        "dentists",
      );
      ensureDir(targetDir);

      const absPath = path.join(targetDir, fileName);
      moveFile(req.file.path, absPath);

      dentist.image = `/uploads/dentists/${fileName}`;
    }

    dentist.name = name;
    dentist.email = email;
    dentist.phone = normalizedPhone; 
    dentist.gender = gender === "female" ? "female" : "male";
    dentist.degree = degree;
    dentist.experience = exp;
    dentist.about = about;
    dentist.speciality = specialityArr;

    await dentist.save();

    return res.json({
      success: true,
      message: "Akkaunt muvaffaqiyatli yangilandi",
      dentist,
    });
  } catch (e) {
    if (e?.code === 11000) {
      return res.json({
        success: false,
        message: "Email yoki telefon takrorlangan",
      });
    }
    return res.json({ success: false, message: e.message });
  }
};

export const adminDentistDetails = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.json({
      success: false,
      message: "Noto‘g‘ri stomatolog ID",
    });
  }

  const dentist = await dentistModel.findById(id).select("-password");

  if (!dentist) {
    return res.json({ success: false, message: "Stomatolog topilmadi" });
  }

  res.json({ success: true, dentist });
};

export const pendingTreatments = async (req, res) => {
  try {
    const treatments = await treatmentModel
      .find({ paymentStatus: { $in: ["UNPAID", "PARTIAL"] } })
      .populate("userId", "name phone")
      .populate("dentistId", "name")
      .populate("appointmentId", "slotDate slotTime")
      .sort({ createdAt: -1 });

    const list = treatments.map((t) => {
      const obj = t.toObject();
      const amount = Math.max(0, Number(obj.amount || 0));
      const paid = Math.max(0, Number(obj.paidAmount || 0));
      const debt = Math.max(0, amount - paid);

      const payments = Array.isArray(obj.payments) ? obj.payments : [];
      const lastPaidAt =
        obj.lastPaidAt ||
        (payments.length ? payments[payments.length - 1]?.paidAt : null);

      return { ...obj, debt, lastPaidAt };
    });

    return res.json({ success: true, treatments: list });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const paymentRequests = async (req, res) => {
  try {
    const treatments = await treatmentModel
      .find({
        requestedPaidNowAt: { $ne: null },
        requestedPaidNow: { $gt: 0 },
      })
      .populate("userId", "name phone")
      .populate("dentistId", "name")
      .populate("appointmentId", "slotDate slotTime")
      .sort({ requestedPaidNowAt: -1 });

    const list = treatments.map((t) => {
      const obj = t.toObject();
      const debt = Math.max(
        0,
        Number(obj.amount || 0) - Number(obj.paidAmount || 0),
      );
      return { ...obj, debt };
    });

    return res.json({ success: true, treatments: list });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const confirmTreatmentPayment = async (req, res) => {
  try {
    const { id } = req.params;

    const t = await treatmentModel.findById(id);
    if (!t) return res.json({ success: false, message: "Davolash topilmadi" });

    const rawPaidNow = req.body?.paidNow;
    const extra =
      rawPaidNow === undefined || rawPaidNow === null || rawPaidNow === ""
        ? Number(t.requestedPaidNow || 0)
        : Number(rawPaidNow || 0);

    if (!Number.isFinite(extra) || extra < 0) {
      return res.json({ success: false, message: "To'lov noto'g'ri" });
    }

    const amount = Math.max(0, Number(t.amount || 0));
    const paid = Math.max(0, Number(t.paidAmount || 0));
    const debt = Math.max(0, amount - paid);

    if (debt <= 0 && extra === 0) {
      t.paidAmount = Number(t.amount || 0);
      t.paymentStatus = "PAID";
      t.lastPaidAt = new Date();

      t.requestedPaidNow = 0;
      t.requestedPaidNowAt = null;

      await t.save();

      const app = await appointmentModel.findById(t.appointmentId);
      if (app) {
        app.amount = t.amount;
        app.debt = 0;
        app.payment = true;
        await app.save();
      }

      return res.json({
        success: true,
        message: "To‘lovsiz yakunlandi",
        added: 0,
        paymentStatus: "PAID",
        paidAmount: t.amount,
        debt: 0,
        lastPaidAt: t.lastPaidAt,
      });
    }

    const paidAt = new Date(); 
    const method = "CASH"; 
    const note = req.body?.note ? String(req.body.note) : "";

    const { added } = applyPaymentToTreatment(t, extra, {
      paidAt,
      method,
      source: "ADMIN_CONFIRM",
      note,
    });

    if (added <= 0) {
      return res.json({ success: false, message: "To'lov qo'shilmadi" });
    }

    t.requestedPaidNow = 0;
    t.requestedPaidNowAt = null;

    await t.save();

    const app = await appointmentModel.findById(t.appointmentId);
    if (app) {
      app.amount = t.amount;
      app.debt = Math.max(0, Number(t.amount || 0) - Number(t.paidAmount || 0));
      app.payment = t.paymentStatus === "PAID";
      await app.save();
    }

    return res.json({
      success: true,
      message:
        t.paymentStatus === "PAID"
          ? "To'lov to'liq tasdiqlandi"
          : "Qisman to'lov tasdiqlandi",
      added,
      paymentStatus: t.paymentStatus,
      paidAmount: t.paidAmount,
      debt: Math.max(0, Number(t.amount || 0) - Number(t.paidAmount || 0)),
      lastPaidAt: t.lastPaidAt,
    });
  } catch (error) {
    console.error("confirmTreatmentPayment error:", error);
    return res.json({ success: false, message: error.message });
  }
};

export const getAdminStats = async (req, res) => {
  try {
    const { range = "all", from, to, dentistId } = req.query;

    const startOfDay = (d) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const endOfDay = (d) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

    const now = new Date();
    let start = null;
    let end = null;
    let rangeLabel = "Barcha vaqt";

    switch (range) {
      case "today": {
        start = startOfDay(now);
        end = endOfDay(now);
        rangeLabel = "Bugun";
        break;
      }
      case "3d": {
        const s = new Date(now);
        s.setDate(s.getDate() - 2);
        start = startOfDay(s);
        end = endOfDay(now);
        rangeLabel = "So‘nggi 3 kun";
        break;
      }
      case "week": {
        const s = new Date(now);
        s.setDate(s.getDate() - 6);
        start = startOfDay(s);
        end = endOfDay(now);
        rangeLabel = "So‘nggi 7 kun";
        break;
      }
      case "month": {
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = endOfDay(now);
        rangeLabel = "Joriy oy";
        break;
      }
      case "season": {
        const q = Math.floor(now.getMonth() / 3);
        start = new Date(now.getFullYear(), q * 3, 1);
        const quarterEndMonth = q * 3 + 2;
        end = endOfDay(new Date(now.getFullYear(), quarterEndMonth + 1, 0));
        rangeLabel = "Joriy chorak";
        break;
      }
      case "year": {
        start = new Date(now.getFullYear(), 0, 1);
        end = endOfDay(now);
        rangeLabel = "Joriy yil";
        break;
      }
      case "custom": {
        const s = from ? new Date(from) : null;
        const e = to ? new Date(to) : null;
        if (s && !isNaN(s.getTime())) start = startOfDay(s);
        if (e && !isNaN(e.getTime())) end = endOfDay(e);
        rangeLabel = "Tanlangan oraliq";
        break;
      }
      default:
        break;
    }

    const hasRange = start && end;

    let dentistObjectId = null;
    if (dentistId && mongoose.Types.ObjectId.isValid(dentistId)) {
      dentistObjectId = new mongoose.Types.ObjectId(dentistId);
    }

    const [totalDentists, totalPatients] = await Promise.all([
      dentistModel.countDocuments(),
      userModel.countDocuments(),
    ]);

    const tMatch = {};
    if (hasRange) tMatch.createdAt = { $gte: start, $lte: end };
    if (dentistObjectId) tMatch.dentistId = dentistObjectId;

    const tAgg = await treatmentModel.aggregate([
      { $match: tMatch },
      {
        $group: {
          _id: null,
          visitsCount: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalPaid: { $sum: "$paidAmount" },
          patientsSet: { $addToSet: { $ifNull: ["$patientId", "$userId"] } },
        },
      },
      {
        $project: {
          _id: 0,
          visitsCount: 1,
          totalAmount: 1,
          totalPaid: 1,
          patientsCount: { $size: "$patientsSet" },
        },
      },
    ]);

    const totalVisits = tAgg[0]?.visitsCount || 0;
    const totalAmount = tAgg[0]?.totalAmount || 0;
    const totalPaid = tAgg[0]?.totalPaid || 0;
    const totalDebt = Math.max(0, totalAmount - totalPaid);
    const patientsCount = tAgg[0]?.patientsCount || 0;

    const appMatch = {};
    if (hasRange) appMatch.slotDate = { $gte: start, $lte: end };
    if (dentistObjectId) appMatch.dentistID = dentistObjectId;

    const appAgg = await appointmentModel.aggregate([
      { $match: appMatch },
      { $group: { _id: null, totalAppointments: { $sum: 1 } } },
      { $project: { _id: 0, totalAppointments: 1 } },
    ]);

    const totalAppointments = appAgg[0]?.totalAppointments || 0;

    const perDentistTreatments = await treatmentModel.aggregate([
      { $match: tMatch },
      {
        $group: {
          _id: "$dentistId",
          visits: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalPaid: { $sum: "$paidAmount" },
          patientsSet: { $addToSet: { $ifNull: ["$patientId", "$userId"] } },
        },
      },
      {
        $project: {
          visits: 1,
          totalAmount: 1,
          totalPaid: 1,
          patientsCount: { $size: "$patientsSet" },
        },
      },
    ]);

    const perDentistApps = await appointmentModel.aggregate([
      { $match: appMatch },
      { $group: { _id: "$dentistID", totalAppointments: { $sum: 1 } } },
      { $project: { totalAppointments: 1 } },
    ]);

    const dentistIds = Array.from(
      new Set([
        ...perDentistTreatments.map((d) => String(d._id)),
        ...perDentistApps.map((d) => String(d._id)),
      ]),
    ).filter(Boolean);

    const dentists = dentistIds.length
      ? await dentistModel
          .find({ _id: { $in: dentistIds } })
          .select("name")
          .lean()
      : [];

    const dentistNameMap = new Map(
      dentists.map((d) => [String(d._id), d.name]),
    );
    const tMap = new Map(perDentistTreatments.map((d) => [String(d._id), d]));
    const aMap = new Map(perDentistApps.map((d) => [String(d._id), d]));

    const byDentist = dentistIds
      .map((id) => {
        const t = tMap.get(id) || {};
        const a = aMap.get(id) || {};

        const amount = Number(t.totalAmount || 0);
        const paid = Number(t.totalPaid || 0);
        const debt = Math.max(0, amount - paid);
        const payRate = amount > 0 ? Math.round((paid / amount) * 100) : 100;

        return {
          dentistId: id,
          name: dentistNameMap.get(id) || "Noma’lum stomatolog",
          visits: Number(t.visits || 0),
          patientsCount: Number(t.patientsCount || 0),
          appointments: Number(a.totalAppointments || 0),
          totalAmount: amount,
          totalPaid: paid,
          totalDebt: debt,
          payRate,
        };
      })
      .sort((x, y) => (y.totalPaid || 0) - (x.totalPaid || 0));

    const payRateAll =
      totalAmount > 0 ? Math.round((totalPaid / totalAmount) * 100) : 100;

    return res.json({
      success: true,
      stats: {
        totalDentists,
        totalPatients,

        range: {
          key: range,
          label: rangeLabel,
          from: hasRange ? start : null,
          to: hasRange ? end : null,
        },
        totalAppointments,
        totalVisits,
        patientsCount,
        totalAmount,
        totalPaid,
        totalDebt,
        payRateAll,
        byDentist,
      },
    });
  } catch (error) {
    console.error(error);
    return res.json({ success: false, message: error.message });
  }
};

export const getInvoice = async (req, res) => {
  try {
    const { id } = req.params;

    const t = await treatmentModel
      .findById(id)
      .populate("userId", "name phone address")
      .populate("dentistId", "name")
      .populate("appointmentId", "slotDate slotTime");

    if (!t) return res.json({ success: false, message: "Davolash topilmadi" });

    const debt = Math.max(0, Number(t.amount || 0) - Number(t.paidAmount || 0));

    return res.json({
      success: true,
      invoice: {
        id: t._id,
        user: t.userId,
        dentist: t.dentistId,
        appointment: t.appointmentId,
        amount: t.amount,
        paidAmount: t.paidAmount,
        debt,
        paymentStatus: t.paymentStatus,
        payments: Array.isArray(t.payments) ? t.payments : [],
        lastPaidAt: t.lastPaidAt || null,
        createdAt: t.createdAt,
      },
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const notifyPatient = async (req, res) => {
  try {
    const { id } = req.params;
    const { channel, message } = req.body;

    const t = await treatmentModel
      .findById(id)
      .populate("userId", "name phone");
    if (!t) return res.json({ success: false, message: "Davolash topilmadi" });

    console.log(
      `[FAKE SEND] channel=${channel} phone=${t.userId.phone} msg=${message}`,
    );

    return res.json({
      success: true,
      message: "Xabar yuborildi (demo). Real SMS API kerak.",
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const debtReportByPatient = async (req, res) => {
  try {
    const sums = await treatmentModel.aggregate([
      {
        $project: {
          userId: 1,
          debt: { $subtract: ["$amount", "$paidAmount"] },
        },
      },
      { $match: { debt: { $gt: 0 } } },
      {
        $group: {
          _id: "$userId",
          totalDebt: { $sum: "$debt" },
        },
      },
      { $sort: { totalDebt: -1 } },
    ]);

    const userIds = sums.map((x) => x._id);
    const users = await userModel
      .find({ _id: { $in: userIds } })
      .select("name phone");
    const map = new Map(users.map((u) => [String(u._id), u]));

    const report = sums.map((x) => ({
      userId: x._id,
      name: map.get(String(x._id))?.name || "",
      phone: map.get(String(x._id))?.phone || "",
      totalDebt: x.totalDebt || 0,
    }));

    return res.json({ success: true, report });
  } catch (e) {
    return res.json({ success: false, message: e.message });
  }
};

export const adminPatientsList = async (req, res) => {
  try {
    const users = await userModel
      .find({})
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    const debtAgg = await treatmentModel.aggregate([
      {
        $project: {
          userId: 1,
          debt: { $subtract: ["$amount", "$paidAmount"] },
        },
      },
      {
        $group: {
          _id: "$userId",
          totalDebt: {
            $sum: {
              $cond: [{ $gt: ["$debt", 0] }, "$debt", 0],
            },
          },
        },
      },
    ]);

    const debtMap = new Map(
      debtAgg.map((x) => [String(x._id), Number(x.totalDebt || 0)]),
    );

    const lastVisitAgg = await appointmentModel.aggregate([
      { $match: { cancelled: { $ne: true } } },
      { $sort: { date: -1 } },
      {
        $group: {
          _id: "$userId",
          lastDate: { $first: "$date" },
          lastSlotDate: { $first: "$slotDate" },
          lastSlotTime: { $first: "$slotTime" },
        },
      },
    ]);

    const lastVisitMap = new Map(
      lastVisitAgg.map((x) => [
        String(x._id),
        {
          lastDate: x.lastDate || null,
          lastSlotDate: x.lastSlotDate || "",
          lastSlotTime: x.lastSlotTime || "",
        },
      ]),
    );

    const list = users.map((u) => {
      const uid = String(u._id);
      const lv = lastVisitMap.get(uid) || {};
      return {
        ...u,
        totalDebt: debtMap.get(uid) || 0,
        lastVisit: lv.lastSlotDate
          ? `${lv.lastSlotDate} ${lv.lastSlotTime || ""}`.trim()
          : "",
        lastVisitTs: lv.lastDate || null,
      };
    });

    return res.json({ success: true, patients: list });
  } catch (e) {
    console.error("adminPatientsList error:", e);
    return res.json({ success: false, message: e.message });
  }
};

export const adminPatientDetails = async (req, res) => {
  try {
    const { id } = req.params; 

    const patient = await userModel.findById(id).select("-password").lean();
    if (!patient)
      return res.json({ success: false, message: "Bemor topilmadi" });

    const apps = await appointmentModel
      .find({ userId: id })
      .populate("dentistID", "name image dentistId")
      .sort({ date: -1 })
      .lean();

    const appointmentIds = apps.map((a) => a._id);

    const treatments = await treatmentModel
      .find({ appointmentId: { $in: appointmentIds } })
      .select(
        "appointmentId dentistId diagnosis procedures nextStep nextVisitDate nextVisitTime amount paidAmount paymentStatus payments lastPaidAt xrays createdAt",
      )
      .lean();

    const tMap = new Map(treatments.map((t) => [String(t.appointmentId), t]));

    const history = apps.map((a) => {
      const t = tMap.get(String(a._id)) || null;

      const amount = Math.max(0, Number(t?.amount || 0));
      const paidAmount = Math.max(0, Number(t?.paidAmount || 0));
      const debt = Math.max(0, amount - paidAmount);

      return {
        appointment: a,
        dentistData: a.dentistID
          ? {
              _id: a.dentistID._id,
              name: a.dentistID.name,
              image: a.dentistID.image,
              dentistId: a.dentistID.dentistId,
            }
          : null,
        treatment: t
          ? {
              ...t,
              amount,
              paidAmount,
              debt,
              payments: Array.isArray(t.payments) ? t.payments : [],
              xrays: Array.isArray(t.xrays) ? t.xrays : [],
            }
          : null,
      };
    });

    const totals = history.reduce(
      (acc, row) => {
        const a = Number(row?.treatment?.amount || 0);
        const p = Number(row?.treatment?.paidAmount || 0);
        acc.totalAmount += a;
        acc.totalPaid += p;
        return acc;
      },
      { totalAmount: 0, totalPaid: 0 },
    );
    totals.totalDebt = Math.max(0, totals.totalAmount - totals.totalPaid);

    return res.json({
      success: true,
      patient,
      totals,
      history,
    });
  } catch (e) {
    console.error("adminPatientDetails error:", e);
    return res.json({ success: false, message: e.message });
  }
};

export const adminCreatePatient = async (req, res) => {
  try {
    let { name, phone, email, DOB, gender, address } = req.body;

    if (!name || !phone || !DOB) {
      return res.json({
        success: false,
        message: "Ism, telefon va tug‘ilgan sana majburiy",
      });
    }

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return res.json({ success: false, message: "Telefon noto‘g‘ri" });
    }

    const emailNormalized =
      email && String(email).trim() ? String(email).trim().toLowerCase() : "";

    if (typeof address === "string") {
      try {
        address = JSON.parse(address);
      } catch {
        address = {};
      }
    }

    const query = [{ phone: normalizedPhone }];
    if (emailNormalized) query.push({ email: emailNormalized });

    const exists = await userModel.findOne({ $or: query });
    if (exists) {
      return res.json({
        success: false,
        message: "Bu telefon yoki email bilan bemor allaqachon mavjud",
      });
    }

    const normalizedGender =
      gender && ["Erkak", "Ayol", "Tanlanmagan"].includes(gender)
        ? gender
        : "Tanlanmagan";

    const patient = await userModel.create({
      name: String(name).trim(),
      phone: normalizedPhone,
      email: emailNormalized || undefined,
      password: "",
      address: address || {},
      DOB: String(DOB),
      gender: normalizedGender,
      needsPasswordSet: true,
      isActivated: false,
    });

    if (req.file) {
      const ext =
        path.extname(req.file.originalname || "") ||
        path.extname(req.file.filename || "") ||
        ".jpg";

      const slug = slugify(patient.name);
      const patientIdPart = patient.patientId || String(patient._id);
      const fileName = `patient_${patientIdPart}_${slug}${ext}`;

      const targetDir = path.join(
        process.cwd(),
        "uploads",
        "public",
        "patients",
      );
      ensureDir(targetDir);

      const absPath = path.join(targetDir, fileName);
      moveFile(req.file.path, absPath);

      patient.image = `/uploads/patients/${fileName}`;
      await patient.save();
    }

    return res.json({
      success: true,
      message:
        "Bemor yaratildi. Bemor keyinchalik ID va tug‘ilgan sana orqali akkauntni faollashtiradi.",
      patient: {
        _id: patient._id,
        patientId: patient.patientId,
        name: patient.name,
        phone: patient.phone,
        DOB: patient.DOB,
        image: patient.image,
      },
    });
  } catch (e) {
    console.error("adminCreatePatient error:", e);
    return res.json({ success: false, message: e.message });
  }
};

export const adminConfirmArrival = async (req, res) => {
  try {
    const { appointmentId } = req.body || {};

    if (!appointmentId) {
      return res.json({
        success: false,
        message: "appointmentId kerak",
      });
    }

    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) {
      return res.json({
        success: false,
        message: "Uchrashuv topilmadi",
      });
    }

    if (appointment.cancelled || appointment.status === "CANCELLED") {
      return res.json({
        success: false,
        message: "Bekor qilingan uchrashuv uchun tasdiqlab bo‘lmaydi",
      });
    }

    if (!appointment.slotDate || !appointment.slotTime) {
      return res.json({
        success: false,
        message: "Slot maʼlumotlari topilmadi",
      });
    }

    const now = new Date();
    const { slotDate, slotTime } = buildNowSlot();
    const ts = now.getTime();

    await releaseLocksByAppointment(appointment._id);

    appointment.slotDate = slotDate;
    appointment.slotTime = slotTime;
    appointment.date = ts;

    if (!appointment.startedAt) {
      appointment.startedAt = ts;
    }

    if (appointment.status === "WAITING") {
      appointment.status = "IN_PROGRESS";
    }

    await appointment.save();

    try {
      await setBusy({
        dentistID: appointment.dentistID,
        appointmentId: appointment._id,
        reason: "APPOINTMENT",
        note: "Admin erta kelgan bemorni tasdiqladi",
      });
    } catch (e) {
      console.error("adminConfirmArrival setBusy error:", e);
    }

    return res.json({
      success: true,
      message: "Bemor kelishi bugunga ko‘chirildi",
      appointmentId: appointment._id,
    });
  } catch (error) {
    console.error("adminConfirmArrival error:", error);
    return res.json({
      success: false,
      message: error.message || "Xatolik",
    });
  }
};
