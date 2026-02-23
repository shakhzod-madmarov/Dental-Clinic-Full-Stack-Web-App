import appointmentModel from "../models/appointmentsModel.js";
import appointmentSlotLockModel from "../models/appointmentSlotLockModel.js";
import { formatYMD, pad2 } from "./date.js";

const WORK_START_MINUTES = 8 * 60;
const WORK_END_MINUTES = 18 * 60;
const SLOT_MINUTES = 60;
const MIN_LEAD_MINUTES = 120;
const LUNCH_BREAKS = [{ from: 12 * 60, to: 13 * 60 }];

const ENFORCE_LUNCH_FOR_STAFF = false;
const ENFORCE_WORK_HOURS_FOR_STAFF = false;

const normalizeTime = (t) => {
  const [h, m] = String(t || "")
    .replace(".", ":")
    .split(":")
    .map((x) => Number(x));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "";
  return `${pad2(h)}:${pad2(m)}`;
};

const assertDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ""));
const assertTime = (t) => /^\d{2}:\d{2}$/.test(String(t || ""));

const timeToMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const minutesToTime = (m) => {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${pad2(h)}:${pad2(mm)}`;
};

const nowLocal = () => new Date();

const isSunday = (dateLike) => {
  const d =
    typeof dateLike === "string"
      ? new Date(`${dateLike}T00:00:00`)
      : new Date(dateLike);
  return d.getDay() === 0;
};

const isInLunchBreak = (startMinutes) =>
  LUNCH_BREAKS.some((b) => startMinutes >= b.from && startMinutes < b.to);

const isWithinWorkingHours = (startMinutes) =>
  startMinutes >= WORK_START_MINUTES &&
  startMinutes + SLOT_MINUTES <= WORK_END_MINUTES;

export const createAppointmentSafe = async ({
  userId,
  dentistID,
  slotDate,
  slotTime,
  userData,
  dentistData,
  createdFrom = "USER",
}) => {
  if (!userId || !dentistID || !slotDate || !slotTime) {
    throw new Error("Maʼlumotlar yetarli emas");
  }

  const normalizedDate = String(slotDate);
  const normalizedTime = normalizeTime(slotTime);

  if (!assertDate(normalizedDate)) throw new Error("Sana noto‘g‘ri formatda");
  if (!assertTime(normalizedTime)) throw new Error("Vaqt noto‘g‘ri formatda");

  const startMinutes = timeToMinutes(normalizedTime);

  const isStaff = createdFrom === "DENTIST" || createdFrom === "ADMIN";

  const now = nowLocal();
  const appDateTime = new Date(`${normalizedDate}T${normalizedTime}:00`);
  if (Number.isNaN(appDateTime.getTime())) {
    throw new Error("Sana yoki vaqt noto‘g‘ri");
  }
  if (appDateTime.getTime() <= now.getTime()) {
    throw new Error(
      "O‘tgan vaqtga uchrashuv yaratib bo‘lmaydi. Iltimos, kelajakdagi vaqtni tanlang.",
    );
  }

  const existing = await appointmentModel
    .findOne({
      dentistID,
      slotDate: normalizedDate,
      slotTime: normalizedTime,
      cancelled: false,
    })
    .select("_id")
    .lean();

  if (existing) {
    throw new Error("Bu vaqt band. Iltimos, boshqa vaqt tanlang.");
  }

  if (!isStaff) {
    if (isSunday(normalizedDate)) {
      throw new Error(
        "Yakshanba kuni onlayn bron yopiq. Iltimos, boshqa kunni tanlang yoki klinikaga qo‘ng‘iroq qiling.",
      );
    }

    if (!isWithinWorkingHours(startMinutes)) {
      throw new Error("Bu vaqt ish jadvalidan tashqarida");
    }

    if (isInLunchBreak(startMinutes)) {
      throw new Error(
        "Bu vaqtda klinika tushlikda, iltimos boshqa vaqt tanlang",
      );
    }

    if (appDateTime.getTime() - now.getTime() < MIN_LEAD_MINUTES * 60 * 1000) {
      throw new Error(
        `Uchrashuvni kamida ${MIN_LEAD_MINUTES / 60} soat oldin band qilish mumkin`,
      );
    }
  }

  if (isStaff) {
    if (ENFORCE_WORK_HOURS_FOR_STAFF && !isWithinWorkingHours(startMinutes)) {
      throw new Error("Bu vaqt ish jadvalidan tashqarida");
    }
    if (ENFORCE_LUNCH_FOR_STAFF && isInLunchBreak(startMinutes)) {
      throw new Error(
        "Bu vaqtda klinika tushlikda, iltimos boshqa vaqt tanlang",
      );
    }
  }

  const bookingKey = `${dentistID}_${normalizedDate}_${normalizedTime}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  let lockDoc;
  try {
    lockDoc = await appointmentSlotLockModel.create({
      dentistID,
      slotDate: normalizedDate,
      slotTime: normalizedTime,
      bookingKey,
    });
  } catch (e) {
    if (String(e?.message || "").includes("E11000")) {
      throw new Error("Bu vaqt band. Iltimos, boshqa vaqt tanlang.");
    }
    throw e;
  }

  try {
    const appointment = await appointmentModel.create({
      userId,
      dentistID,
      slotDate: normalizedDate,
      slotTime: normalizedTime,
      durationMinutes: SLOT_MINUTES,
      cancelled: false,
      isDone: false,
      isMissed: false,
      createdFrom,
      date: appDateTime.getTime(),
    });

    await appointmentSlotLockModel.updateOne(
      { _id: lockDoc._id },
      { $set: { appointmentId: appointment._id } },
    );

    const obj = appointment.toObject();
    if (userData) obj.userData = userData;
    if (dentistData) obj.dentistData = dentistData;

    return obj;
  } catch (e) {
    if (lockDoc?._id) {
      await appointmentSlotLockModel.deleteOne({ _id: lockDoc._id });
    }
    throw e;
  }
};

export const releaseLocksByAppointment = async (appointmentId) => {
  if (!appointmentId) return;
  await appointmentSlotLockModel.deleteMany({ appointmentId });
};

export const getAvailabilityForDentist = async ({
  dentistID,
  startDate,
  days = 7,
}) => {
  if (!dentistID) throw new Error("Stomatolog ID kerak");

  const now = nowLocal();

  let baseDate;
  if (startDate && assertDate(startDate)) {
    const [y, m, d] = startDate.split("-").map(Number);
    baseDate = new Date(y, m - 1, d);
  } else {
    baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  const dayStrings = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    const dateStr = formatYMD(d);

    dayStrings.push(dateStr);
  }

  const [locks, apps] = await Promise.all([
    appointmentSlotLockModel
      .find({ dentistID, slotDate: { $in: dayStrings } })
      .lean(),
    appointmentModel
      .find({ dentistID, slotDate: { $in: dayStrings }, cancelled: false })
      .lean(),
  ]);

  const busySet = new Set();
  for (const l of locks) busySet.add(`${l.slotDate}T${l.slotTime}`);
  for (const a of apps) busySet.add(`${a.slotDate}T${a.slotTime}`);

  const availability = [];

  for (const dateStr of dayStrings) {
    if (isSunday(dateStr)) continue;

    const slots = [];

    for (
      let mins = WORK_START_MINUTES;
      mins + SLOT_MINUTES <= WORK_END_MINUTES;
      mins += SLOT_MINUTES
    ) {
      const timeStr = minutesToTime(mins);

      if (isInLunchBreak(mins)) continue;

      const slotDateTime = new Date(`${dateStr}T${timeStr}:00`);
      if (slotDateTime.getTime() - now.getTime() < MIN_LEAD_MINUTES * 60 * 1000)
        continue;

      if (busySet.has(`${dateStr}T${timeStr}`)) continue;

      slots.push(timeStr);
    }

    availability.push({ slotDate: dateStr, slots });
  }

  return availability;
};
