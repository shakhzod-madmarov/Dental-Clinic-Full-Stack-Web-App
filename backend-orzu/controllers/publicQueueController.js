import crypto from "crypto";
import dentistModel from "../models/dentistModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import { formatYMD } from "../utils/date.js";

const BOOKED_PRIORITY_MINUTES = 10;
const BOOKED_CALL_MINUTES = 5;

const safeStr = (v) => String(v ?? "").trim();

const timingSafeEqualStr = (a, b) => {
  const aa = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
};

const maskPhone = (phoneRaw = "") => {
  const s = String(phoneRaw || "");
  const digits = s.replace(/\s+/g, "");
  if (digits.length <= 6) return "****";
  return `${digits.slice(0, 6)}*****${digits.slice(-2)}`;
};

const pickPatientSafe = (u) => {
  if (!u) return null;
  return {
    patientId: u.patientId || null,
    name: u.name || "—",
    phone: u.phone ? maskPhone(u.phone) : null,
  };
};

const hashSnapshot = (obj) => {
  return crypto.createHash("sha1").update(JSON.stringify(obj)).digest("hex");
};

const slotToMs = (slotDate, slotTime, fallback = 0) => {
  const ms = new Date(`${slotDate}T${slotTime}:00`).getTime();
  return Number.isNaN(ms) ? Number(fallback || 0) : ms;
};

const minutesCeilClamped = (ms) => Math.max(0, Math.ceil(ms / 60000));

export const getPublicQueueSnapshot = async (req, res) => {
  try {
    const provided =
      safeStr(req.headers["x-screen-key"]) || safeStr(req.query?.key);

    const expected = safeStr(process.env.SCREEN_KEY);
    if (!expected) {
      return res.status(500).json({
        success: false,
        message: "SCREEN_KEY not configured",
      });
    }

    if (!provided || !timingSafeEqualStr(provided, expected)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const today = formatYMD(new Date());
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    const dentists = await dentistModel
      .find({})
      .select("_id name image speciality")
      .lean();

    const dentistIds = dentists.map((d) => d._id);

    const allToday = await appointmentModel
      .find({
        dentistID: { $in: dentistIds },
        slotDate: today,
      })
      .sort({
        dentistID: 1,
        createdAt: 1,
        _id: 1,
      })
      .populate("userId", "name phone patientId")
      .lean();

    const grouped = new Map();
    for (const a of allToday) {
      const id = String(a.dentistID);
      if (!grouped.has(id)) grouped.set(id, []);
      grouped.get(id).push(a);
    }

    const dentistQueueCards = dentists.map((d) => {
      const list = grouped.get(String(d._id)) || [];

      const queueMap = new Map();
      list.forEach((a, index) => {
        queueMap.set(String(a._id), index + 1);
      });

      const visible = list.filter(
        (a) =>
          !a.cancelled &&
          (a.status === "WAITING" || a.status === "IN_PROGRESS"),
      );

      const mapped = visible
        .slice()
        .sort((a, b) => {
          const qa = queueMap.get(String(a._id)) || 0;
          const qb = queueMap.get(String(b._id)) || 0;
          return qa - qb;
        })
        .map((a) => ({
          queueNo: queueMap.get(String(a._id)),
          appointmentId: String(a._id),
          status: a.status,
          slotDate: a.slotDate,
          slotTime: a.slotTime,
          isWalkIn: Boolean(a.isWalkIn),
          createdFrom: a.createdFrom || "USER",
          createdAt: a.createdAt,
          slotMs: slotToMs(a.slotDate, a.slotTime, a.date),
          patient: pickPatientSafe(a.userId),
        }));

      const current = mapped.find((x) => x.status === "IN_PROGRESS") || null;
      const waiting = mapped.filter((x) => x.status === "WAITING");
      const dentistFree = !current;

      const bookedWaiting = waiting
        .filter((x) => !x.isWalkIn)
        .sort((a, b) => {
          if (a.slotTime !== b.slotTime)
            return String(a.slotTime).localeCompare(String(b.slotTime));
          return new Date(a.createdAt) - new Date(b.createdAt);
        });

      const walkinWaiting = waiting
        .filter((x) => x.isWalkIn)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

      const firstBooked = bookedWaiting[0] || null;
      const firstWalkIn = walkinWaiting[0] || null;

      let next = null;
      let upcomingBooked = null;

      if (firstBooked) {
        const minsTo = minutesCeilClamped((firstBooked.slotMs || 0) - nowMs);

        upcomingBooked = {
          appointmentId: firstBooked.appointmentId,
          queueNo: firstBooked.queueNo,
          slotDate: firstBooked.slotDate,
          slotTime: firstBooked.slotTime,
          minutesToSlot: minsTo,
          patient: firstBooked.patient,
        };

        const canCallBooked = dentistFree && minsTo <= BOOKED_CALL_MINUTES;

        if (minsTo <= BOOKED_PRIORITY_MINUTES) {
          next = {
            ...firstBooked,
            minutesToSlot: minsTo,
            shouldCall: canCallBooked,
            kind: "BOOKED",
          };
        } else if (firstWalkIn) {
          next = {
            ...firstWalkIn,
            shouldCall: dentistFree,
            kind: "WALK_IN",
          };
        } else {
          next = {
            ...firstBooked,
            minutesToSlot: minsTo,
            shouldCall: canCallBooked,
            kind: "BOOKED",
          };
        }
      } else if (firstWalkIn) {
        next = {
          ...firstWalkIn,
          shouldCall: dentistFree,
          kind: "WALK_IN",
        };
      }

      const strip = (x) => {
        if (!x) return null;
        const { slotMs, ...rest } = x;
        return rest;
      };

      return {
        dentist: {
          id: String(d._id),
          name: d.name,
          image: d.image || "",
          speciality: d.speciality || [],
        },
        current: strip(current),
        next: strip(next),
        upcomingBooked,
        top7: mapped.slice(0, 7).map(strip),
        total: mapped.length,
      };
    });

    const payload = {
      success: true,
      day: today,
      serverTime: nowIso,
      dentists: dentistQueueCards,
    };

    return res.json({
      ...payload,
      snapshotHash: hashSnapshot(payload),
    });
  } catch (e) {
    console.error("public queue error:", e);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
