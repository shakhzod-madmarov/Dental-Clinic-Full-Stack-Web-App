import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import userModel from "../models/userModel.js";
import dentistModel from "../models/dentistModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import treatmentModel from "../models/treatmentModel.js";
import {
  createAppointmentSafe,
  releaseLocksByAppointment,
  getAvailabilityForDentist,
} from "../utils/schedule.js";
import { normalizePhone } from "../utils/phone.js";

import path from "path";
import {
  moveFile,
  ensureDir,
  slugify,
  deletePublicFileByUrl,
} from "../utils/files.js";

const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, gender, DOB } = req.body;
    let address = req.body.address;

    if (!name || !phone || !password || !DOB) {
      return res.json({
        success: false,
        message: "Majburiy maydonlar to‘ldirilmagan",
      });
    }

    const emailNormalized =
      email && String(email).trim() ? String(email).trim().toLowerCase() : "";

    const normalizedPhone = normalizePhone(phone);

    if (!normalizedPhone) {
      return res.json({ success: false, message: "Telefon noto‘g‘ri" });
    }

    if (typeof address === "string") {
      try {
        address = JSON.parse(address);
      } catch {
        address = {};
      }
    }

    const normalizedGender =
      gender && ["Erkak", "Ayol", "Tanlanmagan"].includes(gender)
        ? gender
        : "Tanlanmagan";

    const query = [{ phone: normalizedPhone }];
    if (emailNormalized) query.push({ email: emailNormalized });

    const exists = await userModel.findOne({ $or: query });
    if (exists) {
      return res.json({
        success: false,
        message: "Email yoki telefon mavjud",
      });
    }

    const hashed = await bcrypt.hash(String(password), 10);

    const user = await userModel.create({
      name: String(name).trim(),
      email: emailNormalized || undefined,
      phone: normalizedPhone,
      password: hashed,
      address: address || { line1: "", line2: "" },
      gender: normalizedGender,
      DOB: String(DOB),
      needsPasswordSet: false,
      isActivated: true,
    });

    if (req.file) {
      const ext =
        path.extname(req.file.originalname || "") ||
        path.extname(req.file.filename || "") ||
        ".jpg";

      const slug = slugify(user.name);
      const patientIdPart = user.patientId || String(user._id);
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

      user.image = `/uploads/patients/${fileName}`;
      await user.save();
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        patientId: user.patientId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        image: user.image,
        gender: user.gender,
        DOB: user.DOB,
        address: user.address,
      },
    });
  } catch (error) {
    console.error("registerUser error:", error);
    return res.json({ success: false, message: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.json({ success: false, message: "Ma’lumotlar yetarli emas" });
    }

    let user;

    if (validator.isEmail(String(emailOrPhone))) {
      user = await userModel
        .findOne({ email: String(emailOrPhone).toLowerCase() })
        .select("+password needsPasswordSet isActivated");
    } else {
      const normalizedPhone = normalizePhone(emailOrPhone);
      if (!normalizedPhone) {
        return res.json({ success: false, message: "Telefon noto‘g‘ri" });
      }

      user = await userModel
        .findOne({ phone: normalizedPhone })
        .select("+password needsPasswordSet isActivated");
    }

    if (!user) {
      return res.json({ success: false, message: "Foydalanuvchi topilmadi" });
    }

    if (user.needsPasswordSet) {
      return res.json({
        success: false,
        code: "NEEDS_ACTIVATION",
        message:
          "Akkaunt hali faollashtirilmagan. Bemor ID va tug‘ilgan sana orqali faollashtiring.",
      });
    }

    const ok = await bcrypt.compare(String(password), user.password || "");
    if (!ok) return res.json({ success: false, message: "Parol noto‘g‘ri" });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.json({ success: true, token });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.userId).select("-password");
    res.json({ success: true, userData: user });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.userId);
    if (!user) {
      return res.json({
        success: false,
        message: "Foydalanuvchi topilmadi",
      });
    }

    let { name, email, phone, address, DOB, gender } = req.body;

    if (typeof address === "string") {
      try {
        address = JSON.parse(address);
      } catch {
        address = {};
      }
    }

    const normalizedPhone = normalizePhone(phone || user.phone);
    if (!normalizedPhone) {
      return res.json({ success: false, message: "Telefon noto‘g‘ri" });
    }

    const emailNormalized =
      email && String(email).trim() ? String(email).trim().toLowerCase() : "";

    const or = [{ phone: normalizedPhone }];
    if (emailNormalized) or.push({ email: emailNormalized });

    const exists = await userModel.findOne({
      _id: { $ne: user._id },
      $or: or,
    });
    if (exists) {
      return res.json({
        success: false,
        message: "Email yoki telefon allaqachon mavjud",
      });
    }

    if (name && String(name).trim()) user.name = String(name).trim();
    user.phone = normalizedPhone;
    user.email = emailNormalized || undefined;

    if (["Erkak", "Ayol", "Tanlanmagan"].includes(gender)) {
      user.gender = gender;
    }

    if (DOB) {
      user.DOB = String(DOB);
    }

    if (address && typeof address === "object") {
      user.address = address;
    }

    if (req.file) {
      if (user.image) {
        deletePublicFileByUrl(user.image);
      }

      const ext =
        path.extname(req.file.originalname || "") ||
        path.extname(req.file.filename || "") ||
        ".jpg";

      const slug = slugify(user.name);
      const patientIdPart = user.patientId || String(user._id);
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

      user.image = `/uploads/patients/${fileName}`;
    }

    await user.save();

    return res.json({
      success: true,
      user: {
        _id: user._id,
        patientId: user.patientId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        image: user.image,
        gender: user.gender,
        DOB: user.DOB,
        address: user.address,
      },
    });
  } catch (error) {
    console.error("updateUserProfile error:", error);
    return res.json({ success: false, message: error.message });
  }
};

const getMyAppointments = async (req, res) => {
  try {
    const appointments = await appointmentModel
      .find({ userId: req.userId })
      .populate("dentistID", "name image")
      .sort({ date: -1 });

    const list = appointments.map((a) => {
      const obj = a.toObject();

      return {
        _id: obj._id,
        slotDate: obj.slotDate,
        slotTime: obj.slotTime,
        durationMinutes: obj.durationMinutes,
        cancelled: obj.cancelled,
        status: obj.status,
        createdFrom: obj.createdFrom,
        dentistData: obj.dentistID
          ? {
              _id: obj.dentistID._id,
              name: obj.dentistID.name,
              image: obj.dentistID.image,
            }
          : null,
      };
    });

    res.json({ success: true, appointments: list });
  } catch (error) {
    console.error("getMyAppointments error:", error);
    res.json({ success: false, message: error.message });
  }
};

const bookAppointment = async (req, res) => {
  try {
    const userId = req.userId;
    const { dentistID, slotDate, slotTime } = req.body;

    if (!dentistID || !slotDate || !slotTime) {
      return res.json({ success: false, message: "Maʼlumotlar yetarli emas" });
    }

    const dentistData = await dentistModel.findById(dentistID);
    if (!dentistData) {
      return res.json({ success: false, message: "Stomatolog topilmadi" });
    }

    const userData = await userModel.findById(userId).select("-password");

    let newAppointment;
    try {
      newAppointment = await createAppointmentSafe({
        userId,
        dentistID,
        slotDate,
        slotTime,
        userData,
        dentistData: {
          _id: dentistData._id,
          name: dentistData.name,
          image: dentistData.image,
        },
        createdFrom: "USER",
      });
    } catch (e) {
      return res.json({ success: false, message: e.message });
    }

    res.json({
      success: true,
      message: "Uchrashuv muvaffaqiyatli band qilindi",
      appointment: newAppointment,
    });
  } catch (error) {
    console.error("BOOK APPOINTMENT ERROR:", error);
    res.json({ success: false, message: error.message });
  }
};

const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await appointmentModel.findById(id);
    if (!appointment) {
      return res.json({ success: false, message: "Uchrashuv topilmadi" });
    }

    if (appointment.status === "IN_PROGRESS" || appointment.status === "DONE") {
      return res.json({
        success: false,
        message:
          "Stomatolog tekshiruvni boshlagan. Uchrashuvni bekor qilib bo‘lmaydi.",
      });
    }

    if (appointment.cancelled) {
      return res.json({
        success: false,
        message: "Uchrashuv allaqachon bekor qilingan",
      });
    }

    appointment.cancelled = true;

    await appointment.save();

    await releaseLocksByAppointment(appointment._id);

    const dentist = await dentistModel.findById(appointment.dentistID);
    if (dentist?.slots_booked?.[appointment.slotDate]) {
      dentist.slots_booked[appointment.slotDate] = dentist.slots_booked[
        appointment.slotDate
      ].filter((t) => t !== appointment.slotTime);

      if (!dentist.slots_booked[appointment.slotDate].length) {
        delete dentist.slots_booked[appointment.slotDate];
      }

      await dentist.save();
    }

    return res.json({
      success: true,
      message: "Uchrashuv muvaffaqiyatli bekor qilshtirildi",
    });
  } catch (e) {
    return res.json({ success: false, message: e.message });
  }
};

const getMyTreatments = async (req, res) => {
  try {
    const userId = req.userId;

    const treatments = await treatmentModel
      .find({ userId })
      .populate("dentistId", "name")
      .populate("appointmentId", "slotDate slotTime")
      .sort({ createdAt: -1 });

    const list = treatments.map((t) => {
      const obj = t.toObject();
      const debt = Math.max(0, (obj.amount || 0) - (obj.paidAmount || 0));
      return { ...obj, debt };
    });

    res.json({ success: true, treatments: list });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

const getAvailability = async (req, res) => {
  try {
    const { dentistID, fromDate, days } = req.query;

    if (!dentistID) {
      return res.json({
        success: false,
        message: "Stomatolog ID kerak",
      });
    }

    const numDays = Math.min(Math.max(Number(days) || 7, 1), 14);

    const availability = await getAvailabilityForDentist({
      dentistID,
      startDate: fromDate,
      days: numDays,
    });

    res.json({ success: true, availability });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  getMyTreatments,
  getAvailability,
};
