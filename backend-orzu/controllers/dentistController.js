import mongoose from "mongoose";
import dentistModel from "../models/dentistModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import treatmentModel from "../models/treatmentModel.js";
import notificationModel from "../models/notificationModel.js";
import { setAvailable, setBusy } from "../utils/liveDentistStatus.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  createAppointmentSafe,
  releaseLocksByAppointment,
} from "../utils/schedule.js";
import { autoMissForDentist } from "../utils/autoMiss.js";
import path from "path";
import fs from "fs";
import sharp from "sharp";
import {
  moveFile,
  safeRelPath,
  ensureDir,
  slugify,
  deletePublicFileByUrl,
} from "../utils/files.js";
import { buildNowSlot, formatYMD, formatHM } from "../utils/date.js";
import { toNum, digitsToNum } from "../utils/number.js";
import userModel from "../models/userModel.js";
import { normalizePhone } from "../utils/phone.js";

const ensureActualVisitTime = async (appointment) => {
  if (!appointment.slotDate || !appointment.slotTime) return false;

  const slotDT = new Date(`${appointment.slotDate}T${appointment.slotTime}:00`);
  if (Number.isNaN(slotDT.getTime())) return false;

  const nowTs = Date.now();
  if (slotDT.getTime() <= nowTs) {
    return false;
  }

  await releaseLocksByAppointment(appointment._id);

  const { slotDate, slotTime } = buildNowSlot();
  appointment.slotDate = slotDate;
  appointment.slotTime = slotTime;
  appointment.date = nowTs;

  if (!appointment.startedAt) {
    appointment.startedAt = nowTs;
  }
  return true;
};

const paymentStatusFrom = (amount, paid) => {
  if (amount <= 0) return "UNPAID";
  if (paid >= amount) return "PAID";
  if (paid > 0) return "PARTIAL";
  return "UNPAID";
};

const buildFinancial = (t) => {
  if (!t) return null;
  const amount = Math.max(0, toNum(t.amount));
  const paidAmount = Math.max(0, toNum(t.paidAmount));
  const debt = Math.max(0, amount - paidAmount);
  const payments = Array.isArray(t.payments) ? t.payments : [];
  const lastPaidAt =
    t.lastPaidAt ||
    (payments.length ? payments[payments.length - 1]?.paidAt : null);

  return {
    amount,
    paidAmount,
    paymentStatus: t.paymentStatus || paymentStatusFrom(amount, paidAmount),
    debt,
    treatmentId: t._id,
    payments,
    lastPaidAt,
    requestedPaidNow: toNum(t.requestedPaidNow || 0),
    requestedPaidNowAt: t.requestedPaidNowAt || null,
  };
};

const parseYMD = (s) => {
  const v = String(s || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const ymdLocal = (d) => {
  const x = new Date(d);
  const y = x.getFullYear();
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const monthStart = (now = new Date()) => {
  const x = new Date(now);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
};

export const dentistDashboardStats = async (req, res) => {
  try {
    const dentistId = req.dentistId;

    const dentistObjId = new mongoose.Types.ObjectId(String(dentistId));

    const mode = String(req.query?.mode || "30d").toLowerCase();
    const fromQ = String(req.query?.from || "").trim();
    const toQ = String(req.query?.to || "").trim();

    const now = new Date();

    const parseYMD = (s) => {
      const v = String(s || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
      const d = new Date(`${v}T00:00:00.000Z`);
      return Number.isNaN(d.getTime()) ? null : d;
    };

    const startOfDay = (d) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x;
    };

    const endOfDay = (d) => {
      const x = new Date(d);
      x.setHours(23, 59, 59, 999);
      return x;
    };

    const ymdLocal = (d) => {
      const x = new Date(d);
      const y = x.getFullYear();
      const m = String(x.getMonth() + 1).padStart(2, "0");
      const day = String(x.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    const monthStart = (now = new Date()) => {
      const x = new Date(now);
      x.setDate(1);
      x.setHours(0, 0, 0, 0);
      return x;
    };

    const safeNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

    const splitProcedures = (text) => {
      const s = String(text || "").trim();
      if (!s) return [];
      return s
        .split(/[,;\n\r]+/g)
        .map((x) => x.trim())
        .filter(Boolean)
        .map((x) => (x.length > 60 ? x.slice(0, 60) : x));
    };

    let from = null;
    let to = null;

    if (mode === "today") {
      from = startOfDay(now);
      to = endOfDay(now);
    } else if (mode === "7d") {
      const s = startOfDay(now);
      s.setDate(s.getDate() - 6);
      from = s;
      to = endOfDay(now);
    } else if (mode === "30d") {
      const s = startOfDay(now);
      s.setDate(s.getDate() - 29);
      from = s;
      to = endOfDay(now);
    } else if (mode === "month") {
      from = monthStart(now);
      to = endOfDay(now);
    } else if (mode === "custom") {
      const f = parseYMD(fromQ);
      const t = parseYMD(toQ);
      if (!f || !t) {
        return res.json({
          success: false,
          message: "Custom uchun from=YYYY-MM-DD va to=YYYY-MM-DD kerak",
        });
      }
      from = startOfDay(f);
      to = endOfDay(t);
      if (from.getTime() > to.getTime()) {
        return res.json({
          success: false,
          message: "from sanasi to sanasidan katta bo‘lishi mumkin emas",
        });
      }
    } else {
      const s = startOfDay(now);
      s.setDate(s.getDate() - 29);
      from = s;
      to = endOfDay(now);
    }

    const treatMatch = {
      dentistId: dentistObjId,
      createdAt: { $gte: from, $lte: to },
    };

    const [kpiAgg] = await treatmentModel.aggregate([
      { $match: treatMatch },
      {
        $group: {
          _id: null,
          visits: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalPaid: { $sum: "$paidAmount" },
        },
      },
    ]);

    const visits = safeNum(kpiAgg?.visits);
    const totalAmount = safeNum(kpiAgg?.totalAmount);
    const totalPaid = safeNum(kpiAgg?.totalPaid);
    const totalDebt = Math.max(0, totalAmount - totalPaid);
    const paymentRate =
      totalAmount > 0 ? Math.round((totalPaid / totalAmount) * 100) : 0;

    const patientAgg = await treatmentModel.aggregate([
      { $match: treatMatch },
      { $group: { _id: "$userId" } },
      { $count: "count" },
    ]);
    const uniquePatients = safeNum(patientAgg?.[0]?.count);

    const fromY = ymdLocal(from);
    const toY = ymdLocal(to);

    const appMatch = {
      dentistID: dentistObjId,
      slotDate: { $gte: fromY, $lte: toY },
    };

    const appStatusRows = await appointmentModel.aggregate([
      { $match: appMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const statusSummary = {
      WAITING: 0,
      IN_PROGRESS: 0,
      DONE: 0,
      MISSED: 0,
      CANCELLED: 0,
    };
    for (const r of appStatusRows) {
      const key = String(r?._id || "");
      if (key in statusSummary) statusSummary[key] = safeNum(r.count);
    }

    const trendDays = 14;
    const trendFrom = startOfDay(now);
    trendFrom.setDate(trendFrom.getDate() - (trendDays - 1));
    const trendTo = endOfDay(now);

    const trendRows = await treatmentModel.aggregate([
      {
        $match: {
          dentistId: dentistObjId,
          createdAt: { $gte: trendFrom, $lte: trendTo },
        },
      },
      {
        $group: {
          _id: {
            y: { $year: "$createdAt" },
            m: { $month: "$createdAt" },
            d: { $dayOfMonth: "$createdAt" },
          },
          paid: { $sum: "$paidAmount" },
          amount: { $sum: "$amount" },
          visits: { $sum: 1 },
        },
      },
    ]);

    const mapTrend = new Map();
    for (const r of trendRows) {
      const y = String(r._id?.y).padStart(4, "0");
      const m = String(r._id?.m).padStart(2, "0");
      const d = String(r._id?.d).padStart(2, "0");
      const key = `${y}-${m}-${d}`;
      mapTrend.set(key, {
        date: key,
        paid: safeNum(r.paid),
        amount: safeNum(r.amount),
        visits: safeNum(r.visits),
      });
    }

    const trend = [];
    for (let i = 0; i < trendDays; i++) {
      const dt = new Date(trendFrom);
      dt.setDate(trendFrom.getDate() + i);
      const key = ymdLocal(dt);
      trend.push(
        mapTrend.get(key) || { date: key, paid: 0, amount: 0, visits: 0 },
      );
    }

    const lastTreatments = await treatmentModel
      .find(treatMatch)
      .select("procedures")
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();

    const procCount = {};
    for (const t of lastTreatments) {
      const parts = splitProcedures(t?.procedures);
      for (const p of parts) {
        const k = p.toLowerCase();
        procCount[k] = (procCount[k] || 0) + 1;
      }
    }

    const topProcedures = Object.entries(procCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    return res.json({
      success: true,
      range: { mode, from: ymdLocal(from), to: ymdLocal(to) },
      kpis: {
        visits,
        uniquePatients,
        totalAmount,
        totalPaid,
        totalDebt,
        paymentRate,
      },
      statusSummary,
      trend,
      topProcedures,
    });
  } catch (error) {
    console.error("dentistDashboardStats error:", error);
    return res.json({ success: false, message: "Server xatoligi" });
  }
};

export const dentistList = async (req, res) => {
  try {
    const dentists = await dentistModel
      .find({})
      .select("-password -slots_booked");
    res.json({ success: true, dentists });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const dentistLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const dentist = await dentistModel.findOne({ email }).select("+password");

    if (!dentist) {
      return res.json({
        success: false,
        message: "Email yoki parol noto‘g‘ri",
      });
    }

    const isMatch = await bcrypt.compare(password, dentist.password);
    if (!isMatch) {
      return res.json({
        success: false,
        message: "Email yoki parol noto‘g‘ri",
      });
    }

    const token = jwt.sign({ dentistId: dentist._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.json({ success: true, token });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const dentistProfile = async (req, res) => {
  try {
    const dentist = await dentistModel
      .findById(req.dentistId)
      .select("-password");
    if (!dentist)
      return res.json({ success: false, message: "Stomatolog topilmadi" });
    res.json({ success: true, dentist });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const dentistChangePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body || {};

    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.json({
        success: false,
        message: "Barcha maydonlar majburiy",
      });
    }

    if (String(newPassword).length < 6) {
      return res.json({
        success: false,
        message: "Yangi parol kamida 6 ta belgidan iborat bo‘lsin",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.json({
        success: false,
        message: "Yangi parollar mos emas",
      });
    }

    const dentist = await dentistModel
      .findById(req.dentistId)
      .select("+password");

    if (!dentist) {
      return res.json({
        success: false,
        message: "Stomatolog topilmadi",
      });
    }

    const ok = await bcrypt.compare(String(oldPassword), dentist.password);

    if (!ok) {
      return res.json({
        success: false,
        message: "Eski parol noto‘g‘ri",
      });
    }

    dentist.password = await bcrypt.hash(String(newPassword), 10);
    await dentist.save();

    return res.json({
      success: true,
      message: "Parol muvaffaqiyatli o‘zgartirildi",
    });
  } catch (e) {
    console.error("dentistChangePassword error:", e);
    return res.json({
      success: false,
      message: "Server xatosi",
    });
  }
};

export const updateDentistProfile = async (req, res) => {
  try {
    const dentist = await dentistModel.findById(req.dentistId);
    if (!dentist)
      return res.json({ success: false, message: "Stomatolog topilmadi" });

    let {
      name,
      phone,
      gender,
      speciality,
      degree,
      experience,
      about,
      available,
    } = req.body;

    if (typeof speciality === "string") {
      try {
        speciality = JSON.parse(speciality);
      } catch {}
    }

    const update = {};
    if (name?.trim()) update.name = name.trim();
    if (phone?.trim()) update.phone = phone.trim();
    if (["male", "female"].includes(gender)) update.gender = gender;
    if (Array.isArray(speciality)) update.speciality = speciality;
    if (degree !== undefined) update.degree = String(degree || "");
    const exp = Number(experience);
    if (!Number.isNaN(exp) && exp >= 0) update.experience = exp;
    if (about !== undefined) update.about = String(about || "");
    if (available !== undefined)
      update.available = available === true || available === "true";

    if (req.file) {
      const current = dentist;

      if (current.image) {
        deletePublicFileByUrl(current.image);
      }

      const ext =
        path.extname(req.file.originalname || "") ||
        path.extname(req.file.filename || "") ||
        ".jpg";

      const slug = slugify((name && name.trim()) || current.name);
      const dentistIdPart = current.dentistId || String(current._id);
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

      update.image = `/uploads/dentists/${fileName}`;
    }

    const updated = await dentistModel
      .findByIdAndUpdate(req.dentistId, update, { new: true })
      .select("-password");

    res.json({
      success: true,
      message: "Akkaunt muvaffaqiyatli yangilandi",
      dentist: updated,
    });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const dentistAppointments = async (req, res) => {
  try {
    autoMissForDentist(req.dentistId).catch((e) => {
      console.error("autoMissForDentist failed:", e.message);
    });
    const apps = await appointmentModel
      .find({ dentistID: req.dentistId })
      .populate("userId", "name phone image")
      .sort({ date: -1 });

    const appointmentIds = apps.map((a) => a._id);

    const treatments = await treatmentModel
      .find({ appointmentId: { $in: appointmentIds } })
      .select(
        "_id appointmentId amount paidAmount paymentStatus requestedPaidNow requestedPaidNowAt payments lastPaidAt",
      )
      .lean();

    const byAppointment = {};
    for (const t of treatments) {
      byAppointment[String(t.appointmentId)] = buildFinancial(t);
    }

    const list = apps.map((a) => {
      const obj = a.toObject();
      const fin = byAppointment[String(obj._id)] || null;

      return {
        ...obj,
        userData: obj.userId
          ? {
              _id: obj.userId._id,
              name: obj.userId.name,
              phone: obj.userId.phone,
              image: obj.userId.image,
            }
          : null,
        userId: obj.userId?._id || obj.userId,
        financial: fin,
        lastPaidAt: fin?.lastPaidAt ?? null,
      };
    });

    return res.json({ success: true, appointments: list });
  } catch (error) {
    console.error("dentistAppointments error:", error);
    return res.json({ success: false, message: "Server xatoligi" });
  }
};

export const dentistPatients = async (req, res) => {
  try {
    const apps = await appointmentModel
      .find({ dentistID: req.dentistId })
      .populate("userId", "name phone image")
      .sort({ date: -1 });

    const seen = new Set();
    const patients = [];
    const userIdsSet = new Set();

    for (const a of apps) {
      const uid = String(a.userId?._id || a.userId);
      if (!uid) continue;

      userIdsSet.add(uid);

      if (seen.has(uid)) continue;
      seen.add(uid);

      patients.push({
        userId: a.userId?._id,
        name: a.userId?.name || "",
        phone: a.userId?.phone || "",
        image: a.userId?.image || "",
        lastVisitAt: a.startedAt || a.date || null,
      });
    }

    let debtByUser = {};
    const userIds = Array.from(userIdsSet);

    if (userIds.length) {
      const treatments = await treatmentModel
        .find({ dentistId: req.dentistId, userId: { $in: userIds } })
        .select("userId amount paidAmount")
        .lean();

      debtByUser = treatments.reduce((acc, t) => {
        const uid = String(t.userId);
        const debt = Math.max(0, toNum(t.amount) - toNum(t.paidAmount));
        acc[uid] = (acc[uid] || 0) + debt;
        return acc;
      }, {});
    }

    const enriched = patients.map((p) => ({
      ...p,
      totalDebt: debtByUser[String(p.userId)] || 0,
    }));

    res.json({ success: true, patients: enriched });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const dentistStartAppointment = async (req, res) => {
  try {
    const dentistID = req.dentistId;
    const { appointmentId } = req.body;

    if (!appointmentId) {
      return res.json({ success: false, message: "appointmentId kerak" });
    }

    const appointment = await appointmentModel.findOne({
      _id: appointmentId,
      dentistID,
      cancelled: false,
      status: "WAITING",
    });

    if (!appointment) {
      return res.json({
        success: false,
        message: "Uchrashuvni boshlab bo‘lmaydi",
      });
    }

    const active = await appointmentModel.findOne({
      dentistID,
      status: "IN_PROGRESS",
      cancelled: false,
    });

    if (active) {
      return res.json({
        success: false,
        message: "Avvalgi qabul tugatilmagan",
      });
    }

    appointment.status = "IN_PROGRESS";
    appointment.startedAt = Date.now();
    await appointment.save();

    await setBusy({
      dentistID,
      appointmentId: appointment._id,
      reason: appointment.isWalkIn ? "WALK_IN" : "APPOINTMENT",
    });

    return res.json({
      success: true,
      message: "Qabul boshlandi",
      appointmentId: appointment._id,
    });
  } catch (e) {
    return res.json({ success: false, message: e.message || "Xatolik" });
  }
};

export const payAppointmentDebt = async (req, res) => {
  try {
    const appointmentId = String(req.body?.appointmentId || "").trim();
    const payAmount = digitsToNum(req.body?.payAmount);

    if (!appointmentId || payAmount <= 0) {
      return res.json({
        success: false,
        message: "To‘lov summasi yoki uchrashuv noto‘g‘ri",
      });
    }

    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment)
      return res.json({ success: false, message: "Uchrashuv topilmadi" });

    if (String(appointment.dentistID) !== String(req.dentistId)) {
      return res.json({
        success: false,
        message: "Sizga tegishli bo‘lmagan uchrashuv",
      });
    }

    if (appointment.cancelled) {
      return res.json({
        success: false,
        message: "Bekor qilingan uchrashuvga to‘lov qo‘shib bo‘lmaydi",
      });
    }

    const treatment = await treatmentModel.findOne({ appointmentId }).exec();
    if (!treatment) {
      return res.json({
        success: false,
        message: "Davolash maʼlumoti topilmadi (avval checkout qiling)",
      });
    }

    const amount = Math.max(0, toNum(treatment.amount));
    const paid = Math.max(0, toNum(treatment.paidAmount));
    const debt = Math.max(0, amount - paid);

    if (amount <= 0)
      return res.json({
        success: false,
        message: "Narx 0 bo‘lsa to‘lov so‘rovi yuborilmaydi",
      });
    if (debt <= 0)
      return res.json({ success: true, message: "Bu uchrashuvda qarz yo‘q" });
    if (payAmount > debt)
      return res.json({
        success: false,
        message: "So‘rov qarzdan katta bo‘lishi mumkin emas",
      });

    const newRequest = Math.min(payAmount, debt);
    const prevReq = Math.max(0, toNum(treatment.requestedPaidNow || 0));
    const nextReq = Math.min(debt, prevReq + newRequest);

    treatment.requestedPaidNow = nextReq;
    treatment.requestedPaidNowAt = new Date();
    await treatment.save();

    return res.json({
      success: true,
      message:
        "To‘lov so‘rovi adminga yuborildi. Tasdiqlangandan keyin hisobga tushadi.",
      requestedPaidNow: treatment.requestedPaidNow,
      requestedPaidNowAt: treatment.requestedPaidNowAt,
    });
  } catch (error) {
    console.error("payAppointmentDebt error:", error);
    res.json({ success: false, message: "Server xatoligi" });
  }
};

export const dentistPatientHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) return res.json({ success: false, message: "Bemor ID kerak" });

    const apps = await appointmentModel
      .find({ dentistID: req.dentistId, userId })
      .populate("userId") 
      .sort({ date: -1 });

    if (!apps.length) {
      return res.json({
        success: true,
        patient: null,
        totals: { totalDebt: 0, totalAmount: 0, totalPaid: 0 },
        history: [],
      });
    }

    const appointmentIds = apps.map((a) => a._id);

    const treatments = await treatmentModel
      .find({ appointmentId: { $in: appointmentIds } })
      .select(
        "_id appointmentId diagnosis procedures nextStep nextVisitDate nextVisitTime amount paidAmount paymentStatus payments lastPaidAt createdAt xrays",
      )
      .lean();

    const dentist = await dentistModel
      .findById(req.dentistId)
      .select("name phone image degree speciality")
      .lean();

    const dentistData = dentist
      ? {
          _id: dentist._id,
          name: dentist.name,
          phone: dentist.phone,
          image: dentist.image,
          degree: dentist.degree,
          speciality: dentist.speciality,
        }
      : null;

    const byAppointment = {};
    let totalAmount = 0;
    let totalPaid = 0;
    let totalDebt = 0;

    for (const t of treatments) {
      const fin = buildFinancial(t);

      const obj = {
        _id: t._id,
        treatmentId: t._id,

        diagnosis: t.diagnosis || "",
        procedures: t.procedures || "",
        nextStep: t.nextStep || "",

        nextVisitDate: t.nextVisitDate || "",
        nextVisitTime: t.nextVisitTime || "",

        amount: fin?.amount || 0,
        paidAmount: fin?.paidAmount || 0,
        paymentStatus: fin?.paymentStatus || "UNPAID",
        debt: fin?.debt || 0,
        payments: fin?.payments || [],
        lastPaidAt: fin?.lastPaidAt || null,

        xrays: Array.isArray(t.xrays) ? t.xrays : [],
        createdAt: t.createdAt,
      };

      byAppointment[String(t.appointmentId)] = obj;

      totalAmount += obj.amount;
      totalPaid += obj.paidAmount;
      totalDebt += obj.debt;
    }

    const u = apps[0].userId;
    const patient = {
      _id: u?._id || userId,
      id: String(u?._id || userId),
      patientId: u?.patientId || "",

      name: u?.name || "",
      phone: u?.phone || "",
      email: u?.email || "",

      gender: u?.gender || "",
      DOB: u?.DOB || u?.dob || null,

      address: u?.address || {},
      createdAt: u?.createdAt || null,

      image: u?.image || "",
    };

    const history = apps.map((a) => {
      const plain = a.toObject();

      const isCancelled = Boolean(plain.isCancelled || plain.cancelled);

      const appointment = {
        ...plain,
        isCancelled,
        cancelled: Boolean(plain.cancelled),
        userId: plain.userId?._id || plain.userId,
        userData: plain.userId
          ? {
              _id: plain.userId._id,
              name: plain.userId.name,
              phone: plain.userId.phone,
              image: plain.userId.image,
            }
          : null,

        dentistId: dentistData?._id || plain.dentistID,
        dentistData: dentistData,
      };

      return {
        appointment,
        dentistData: dentistData,
        treatment: byAppointment[String(a._id)] || null,
      };
    });

    return res.json({
      success: true,
      patient,
      totals: { totalDebt, totalAmount, totalPaid },
      history,
    });
  } catch (error) {
    console.error(error);
    return res.json({ success: false, message: error.message });
  }
};

export const checkoutVisit = async (req, res) => {
  try {
    const appointmentId = String(req.body?.appointmentId || "").trim();
    const diagnosis = String(req.body?.diagnosis || "");
    const procedures = String(req.body?.procedures || "");
    const nextStep = String(req.body?.nextStep || "");
    const nextVisitDate = String(req.body?.nextVisitDate || "");
    const nextVisitTime = String(req.body?.nextVisitTime || "");
    const amount = digitsToNum(req.body?.amount);
    const paidNow = digitsToNum(req.body?.paidNow);

    if (!appointmentId)
      return res.json({ success: false, message: "Uchrashuv ID kerak" });
    if (!diagnosis.trim())
      return res.json({ success: false, message: "Diagnos majburiy" });
    if (amount < 0)
      return res.json({ success: false, message: "Umumiy narx noto‘g‘ri" });
    if (paidNow < 0)
      return res.json({ success: false, message: "To‘langan summa noto‘g‘ri" });
    if (paidNow > amount)
      return res.json({
        success: false,
        message: "To‘langan summa umumiy narxdan katta bo‘lishi mumkin emas",
      });

    const appointment = await appointmentModel
      .findById(appointmentId)
      .populate("userId", "patientId name");
    if (!appointment)
      return res.json({ success: false, message: "Uchrashuv topilmadi" });

    if (String(appointment.dentistID) !== String(req.dentistId)) {
      return res.json({
        success: false,
        message: "Sizga tegishli bo‘lmagan uchrashuv",
      });
    }

    if (appointment.cancelled) {
      return res.json({
        success: false,
        message: "Bekor qilingan uchrashuvni yakunlab bo‘lmaydi",
      });
    }

    if (nextVisitDate.trim() && nextVisitTime.trim()) {
      const normalizedNextDate = String(nextVisitDate).trim();
      const normalizedNextTime = String(nextVisitTime).trim();

      const candidate = new Date(
        `${normalizedNextDate}T${normalizedNextTime}:00`,
      );
      if (Number.isNaN(candidate.getTime())) {
        return res.json({
          success: false,
          message: "Keyingi ko‘rik sanasi yoki vaqti noto‘g‘ri",
        });
      }

      const now = new Date();
      if (candidate.getTime() <= now.getTime()) {
        return res.json({
          success: false,
          message:
            "Keyingi ko‘rik o‘tgan vaqtda bo‘lishi mumkin emas. Iltimos, kelajakdagi vaqtni tanlang.",
        });
      }

      const existingNext = await appointmentModel
        .findOne({
          dentistID: appointment.dentistID,
          slotDate: normalizedNextDate,
          slotTime: normalizedNextTime,
          cancelled: { $ne: true },
          _id: { $ne: appointment._id },
        })
        .select("_id")
        .lean();

      if (existingNext) {
        return res.json({
          success: false,
          message:
            "Bu sana va vaqtda allaqachon uchrashuv bor. Iltimos, boshqa vaqtni tanlang.",
        });
      }
    }

    await ensureActualVisitTime(appointment);

    appointment.status = "DONE";

    let treatment = await treatmentModel.findOne({ appointmentId }).exec();

    if (!treatment) {
      treatment = await treatmentModel.create({
        userId: appointment.userId,
        dentistId: appointment.dentistID,
        appointmentId: appointment._id,
        diagnosis,
        procedures,
        nextStep,
        nextVisitDate,
        nextVisitTime,
        amount: Math.max(0, amount),
        paidAmount: 0,
        paymentStatus: "UNPAID",
        payments: [],
        lastPaidAt: null,
        requestedPaidNow: 0,
        requestedPaidNowAt: null,
        xrays: [],
      });
    } else {
      treatment.diagnosis = diagnosis;
      treatment.procedures = procedures;
      treatment.nextStep = nextStep;
      treatment.nextVisitDate = nextVisitDate;
      treatment.nextVisitTime = nextVisitTime;

      treatment.amount = Math.max(0, amount);
      const alreadyPaid = Math.max(0, toNum(treatment.paidAmount));
      treatment.paidAmount = alreadyPaid > amount ? amount : alreadyPaid;
      treatment.paymentStatus = paymentStatusFrom(
        treatment.amount,
        treatment.paidAmount,
      );
    }

    if (req.files && req.files.length) {
      const treatmentId = String(treatment._id);
      const patientDoc = appointment.userId;

      const patientIdFolder =
        (patientDoc && patientDoc.patientId) ||
        String(patientDoc?._id || appointment.userId);

      const patientNameSlug = slugify(patientDoc?.name || "patient");

      const now = new Date();
      const pad2 = (n) => String(n).padStart(2, "0");
      const ts = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(
        now.getDate(),
      )}_${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;

      const targetDir = path.join(
        process.cwd(),
        "uploads",
        "private",
        "patients",
        patientIdFolder,
        "treatments",
        treatmentId,
      );

      ensureDir(targetDir);

      for (let index = 0; index < req.files.length; index++) {
        const f = req.files[index];

        const fileName = `${patientIdFolder}_${patientNameSlug}_${ts}_${index + 1}.jpg`;
        const finalAbsPath = path.join(targetDir, fileName);

        await sharp(f.path).rotate().jpeg({ quality: 90 }).toFile(finalAbsPath);

        try {
          fs.existsSync(f.path) && fs.unlinkSync(f.path);
        } catch {}

        const st = fs.statSync(finalAbsPath);

        treatment.xrays.push({
          path: safeRelPath(finalAbsPath),
          originalName: f.originalname || "",
          mimeType: "image/jpeg",
          sizeBytes: st.size,
          uploadedAt: new Date(),
        });
      }
    }

    let nextAppointmentId = null;
    if (nextVisitDate.trim() && nextVisitTime.trim()) {
      try {
        const nextApp = await createAppointmentSafe({
          userId: appointment.userId,
          dentistID: appointment.dentistID,
          slotDate: nextVisitDate,
          slotTime: nextVisitTime,
          createdFrom: "DENTIST",
        });
        nextAppointmentId = nextApp._id;
      } catch (e) {
        if (req.files) {
          for (const f of req.files) {
            fs.existsSync(f.path) && fs.unlinkSync(f.path);
          }
        }
        throw e;
      }
    }

    treatment.nextAppointmentId = nextAppointmentId;

    const total = Math.max(0, toNum(treatment.amount));
    const alreadyPaid = Math.max(0, toNum(treatment.paidAmount));
    const debt = Math.max(0, total - alreadyPaid);

    if (paidNow > 0 && debt > 0) {
      treatment.requestedPaidNow = Math.min(paidNow, debt);
      treatment.requestedPaidNowAt = new Date();
    } else {
      treatment.requestedPaidNow = 0;
      treatment.requestedPaidNowAt = null;
    }

    await treatment.save();
    await appointment.save();
    await setAvailable(req.dentistId, { finishedAt: Date.now() });

    res.json({
      success: true,
      message:
        treatment.requestedPaidNow > 0
          ? "Qabul saqlandi va to‘lov so‘rovi adminga yuborildi."
          : "Qabul saqlandi.",
      treatmentId: treatment._id,
      nextAppointmentId,
      requestedPaidNow: treatment.requestedPaidNow || 0,
    });
  } catch (e) {
    console.error("checkoutVisit error:", e);
    res.json({ success: false, message: e.message });
  }
};

const buildRangeStats = async (dentistId, daysBack) => {
  const now = new Date();

  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (daysBack - 1));

  const match = { dentistId, createdAt: { $gte: start, $lte: end } };

  const rows = await treatmentModel.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalAmount: { $sum: "$amount" },
        totalPaid: { $sum: "$paidAmount" },
        count: { $sum: 1 },
      },
    },
  ]);

  if (!rows.length)
    return { totalAmount: 0, totalPaid: 0, totalDebt: 0, count: 0 };

  const { totalAmount = 0, totalPaid = 0, count = 0 } = rows[0];
  return {
    totalAmount,
    totalPaid,
    totalDebt: Math.max(0, totalAmount - totalPaid),
    count,
  };
};

export const dentistEarningsOverview = async (req, res) => {
  try {
    const dentistId = req.dentistId;

    const [today, week, month] = await Promise.all([
      buildRangeStats(dentistId, 1),
      buildRangeStats(dentistId, 7),
      buildRangeStats(dentistId, 30),
    ]);

    res.json({ success: true, overview: { today, week, month } });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const getDentistNotifications = async (req, res) => {
  try {
    const list = await notificationModel
      .find({
        receiverRole: "DENTIST",
        receiverId: req.dentistId,
        isRead: false,
      })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, notifications: list });
  } catch (e) {
    res.json({ success: false, message: e.message });
  }
};

export const markDentistNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;

    await notificationModel.updateOne(
      { _id: id, receiverRole: "DENTIST", receiverId: req.dentistId },
      { $set: { isRead: true } },
    );

    res.json({ success: true });
  } catch (e) {
    res.json({ success: false, message: e.message });
  }
};

export const dentistCreatePatient = async (req, res) => {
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
    console.error("dentistCreatePatient error:", e);
    return res.json({ success: false, message: e.message });
  }
};