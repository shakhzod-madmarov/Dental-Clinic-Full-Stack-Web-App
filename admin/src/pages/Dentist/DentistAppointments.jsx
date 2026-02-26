import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DentistContext } from "../../context/DentistContext";
import { formatDMY, formatWeekdayDMY } from "../../utils/date";
import WalkInModal from "../../components/WalkInModal";
import { useAppointmentsDayPagination } from "../../hooks/useAppointmentsDayPagination";
import { normalizeText } from "../../utils/text";

const pad2 = (n) => String(n).padStart(2, "0");
const digitsOnly = (v) => String(v ?? "").replace(/\D/g, "");

const formatMoney = (n) => {
  const num = Number(n || 0);
  try {
    return `${num.toLocaleString()} so‘m`;
  } catch {
    return `${num} so‘m`;
  }
};

const formatTime24 = (t) => {
  if (!t) return "";
  const s = String(t).trim();

  if (/^\d{2}:\d{2}$/.test(s)) return s;

  const m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (m) {
    let hh = Number(m[1]);
    const mm = Number(m[2]);
    const ap = m[3].toUpperCase();
    if (ap === "AM") {
      if (hh === 12) hh = 0;
    } else {
      if (hh !== 12) hh += 12;
    }
    return `${pad2(hh)}:${pad2(mm)}`;
  }

  if (/^\d{1,2}:\d{2}/.test(s)) {
    const parts = s.split(":");
    const hh = pad2(Number(parts[0]));
    const mm = pad2(Number(String(parts[1]).slice(0, 2)));
    return `${hh}:${mm}`;
  }

  return s;
};

const createdFromLabel = (v) => {
  if (v === "DENTIST") return ["Stomatolog yozgan", "text-blue-700 bg-blue-50"];
  if (v === "ADMIN") return ["Admin yozgan", "text-purple-700 bg-purple-50"];
  return ["Bemor yozgan", "text-gray-700 bg-gray-100"];
};

const getDebt = (a) => {
  const fin = a?.financial || null;
  if (!fin) return 0;
  if (fin.debt !== undefined) return Math.max(0, Number(fin.debt || 0));
  return Math.max(0, Number(fin.amount || 0) - Number(fin.paidAmount || 0));
};

const timeDigitsToNormalized = (digits) => {
  const d = digitsOnly(digits).slice(0, 4);
  if (d.length !== 4) return "";
  const hh = Number(d.slice(0, 2));
  const mm = Number(d.slice(2, 4));
  return `${pad2(hh)}:${pad2(mm)}`;
};

const validateTimeDigits = (digits) => {
  const d = digitsOnly(digits).slice(0, 4);
  if (!d) return ""; 
  if (d.length < 4) return "Vaqtni 4 ta raqam bilan kiriting (masalan 1830).";
  const hh = Number(d.slice(0, 2));
  const mm = Number(d.slice(2, 4));
  if (hh < 0 || hh > 23) return "Soat 00–23 oralig‘ida bo‘lishi kerak";
  if (mm < 0 || mm > 59) return "Daqiqa 00–59 oralig‘ida bo‘lishi kerak";
  return "";
};

const computeDerivedStatus = ({ a }) => {
  const isCancelled = Boolean(a?.cancelled || a?.status === "CANCELLED");
  if (isCancelled) return { key: "CANCELLED", minsLeft: null };

  if (a?.status === "DONE") return { key: "DONE", minsLeft: null };
  if (a?.status === "IN_PROGRESS")
    return { key: "IN_PROGRESS", minsLeft: null };
  if (a?.status === "MISSED") return { key: "MISSED", minsLeft: null };

  return { key: "WAITING", minsLeft: null };
};

const statusBadge = (derived, a) => {
  const key = derived.key;

  if (key === "CANCELLED") {
    return ["Bekor qilingan", "bg-red-50 text-red-700 ring-red-200"];
  }

  if (key === "MISSED" || key === "MISSED_UI") {
    return ["Kelmagan", "bg-orange-50 text-orange-700 ring-orange-200"];
  }

  if (key === "IN_PROGRESS") {
    return ["Qabul qilinmoqda", "bg-blue-50 text-blue-700 ring-blue-200"];
  }

  if (key === "DONE") {
    if (a?.financial?.paymentStatus === "PAID") {
      return [
        "Yakunlangan (to‘langan)",
        "bg-green-50 text-green-700 ring-green-200",
      ];
    }
    return [
      "Yakunlangan (qarz bor)",
      "bg-green-50 text-green-700 ring-green-200",
    ];
  }

  return ["Kutilmoqda", "bg-yellow-50 text-yellow-800 ring-yellow-200"];
};

const PayInModal = ({ open, onClose, appointment, onSubmitPay }) => {
  const [payAmount, setPayAmount] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      setPayAmount("");
      setErr("");
    }, 0);
    return () => clearTimeout(id);
  }, [open]);

  if (!open) return null;

  const fin = appointment?.financial || null;
  const debt = getDebt(appointment);
  const payNum = Number(digitsOnly(payAmount) || 0);

  const patientObj = appointment?.userData || appointment?.userId || {};
  const name = patientObj?.name || "Bemor";

  const invalid = !digitsOnly(payAmount) || payNum <= 0 || payNum > debt;

  const handleSubmit = async () => {
    if (invalid) {
      if (!digitsOnly(payAmount)) setErr("To‘lov summasini kiriting.");
      else if (payNum <= 0) setErr("To‘lov 0 dan katta bo‘lishi kerak.");
      else if (payNum > debt)
        setErr("To‘lov qarzdan katta bo‘lishi mumkin emas.");
      return;
    }

    const res = await onSubmitPay({
      appointmentId: appointment?._id,
      payAmount: payNum,
    });

    if (res?.ok === false) {
      setErr(res.message || "Xatolik yuz berdi");
      return;
    }

    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden">
        <div className="p-5 border-b flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-primary">
              To‘lov qo‘shish
            </h3>
            <p className="text-sm text-gray-600 mt-1">👤 {name}</p>
            <p className="text-xs text-gray-500 mt-1">
              {formatDMY(appointment?.slotDate)} • ⏰{" "}
              {formatTime24(appointment?.slotTime)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-2 text-sm rounded-xl border hover:bg-gray-50"
          >
            Yopish
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-gray-50 rounded-xl p-3 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-600">Narx</span>
              <span className="font-semibold">
                {fin ? formatMoney(fin.amount) : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">To‘langan</span>
              <span className="font-semibold text-green-700">
                {fin ? formatMoney(fin.paidAmount) : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Qarz</span>
              <span className="font-semibold text-red-600">
                {formatMoney(debt)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium">
              Hozir olingan summa *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={payAmount}
              onChange={(e) => {
                setErr("");
                setPayAmount(digitsOnly(e.target.value));
              }}
              className="w-full border rounded-xl px-3 py-2 text-sm bg-white"
              placeholder="Masalan: 50000"
            />

            {digitsOnly(payAmount) && !err && (
              <p className="text-xs mt-1">
                {payNum === debt && (
                  <span className="text-green-600 font-medium">
                    Qarz to‘liq yopiladi
                  </span>
                )}

                {payNum < debt && payNum > 0 && (
                  <span className="text-gray-600">
                    <b>{formatMoney(payNum)}</b> olinadi, qolgan qarz:{" "}
                    <b className="text-red-600">{formatMoney(debt - payNum)}</b>
                  </span>
                )}

                {payNum > debt && (
                  <span className="text-red-600 font-medium">
                    Kiritilgan summa qarzdan katta
                  </span>
                )}
              </p>
            )}

            {err && <p className="text-xs text-red-600 mt-1">{err}</p>}
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border hover:bg-white text-sm"
            >
              Bekor qilish
            </button>
            <button
              onClick={handleSubmit}
              disabled={invalid}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                invalid ? "bg-gray-300 text-gray-600" : "bg-primary text-white"
              }`}
            >
              Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const CheckoutModal = ({ open, onClose, onSubmit, appointment }) => {
  const fin = appointment?.financial || null;

  const [form, setForm] = useState({
    diagnosis: "",
    procedures: "",
    nextStep: "",
    nextVisitDate: "",
    nextVisitTimeDigits: "",
    amount: "",
    paidNow: "0",
  });

  const [xrays, setXrays] = useState([]);
  const [inlineError, setInlineError] = useState("");
  const [timeError, setTimeError] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (!open) return;

    const preAmount =
      fin?.amount !== undefined && fin?.amount !== null
        ? String(fin.amount)
        : "";

    const id = setTimeout(() => {
      setForm({
        diagnosis: "",
        procedures: "",
        nextStep: "",
        nextVisitDate: "",
        nextVisitTimeDigits: "",
        amount: digitsOnly(preAmount),
        paidNow: "0",
      });
      setXrays([]);
      setInlineError("");
      setTimeError("");
    }, 0);

    return () => clearTimeout(id);
  }, [open, fin?.amount]);

  if (!open) return null;

  const amountNum = Number(digitsOnly(form.amount) || 0);
  const paidNum = Number(digitsOnly(form.paidNow) || 0);
  const remaining = Math.max(0, amountNum - paidNum);

  const nextDateFilled = Boolean(String(form.nextVisitDate || "").trim());
  const nextTimeFilled = Boolean(String(form.nextVisitTimeDigits || "").trim());
  const nextVisitIncomplete =
    (nextDateFilled && !nextTimeFilled) || (!nextDateFilled && nextTimeFilled);

  const invalid =
    !String(form.diagnosis || "").trim() ||
    digitsOnly(form.amount) === "" ||
    amountNum < 0 ||
    paidNum < 0 ||
    paidNum > amountNum ||
    nextVisitIncomplete ||
    Boolean(timeError);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setInlineError("");

    if (name === "amount" || name === "paidNow") {
      setForm((p) => ({ ...p, [name]: digitsOnly(value) }));
      return;
    }

    if (name === "nextVisitTimeDigits") {
      const d = digitsOnly(value).slice(0, 4);
      const err = validateTimeDigits(d);
      setTimeError(err);
      setForm((p) => ({ ...p, nextVisitTimeDigits: d }));
      return;
    }

    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleSubmit = async () => {
    if (nextVisitIncomplete) {
      setInlineError(
        "Keyingi ko‘rik uchun sana va vaqt ikkalasi ham to‘ldirilishi kerak.",
      );
      return;
    }
    if (timeError) return;

    if (form.nextVisitTimeDigits && form.nextVisitTimeDigits.length < 4) {
      setInlineError("Vaqtni 4 ta raqam bilan kiriting (masalan 1830).");
      return;
    }

    if (
      !String(form.diagnosis || "").trim() ||
      digitsOnly(form.amount) === "" ||
      paidNum > amountNum
    ) {
      setInlineError("Iltimos, majburiy maydonlarni to‘g‘ri to‘ldiring.");
      return;
    }

    const nextVisitTime = form.nextVisitTimeDigits
      ? timeDigitsToNormalized(form.nextVisitTimeDigits)
      : "";

    const hasNextDate = Boolean(form.nextVisitDate);
    const hasNextTime = Boolean(nextVisitTime);

    if (hasNextDate && hasNextTime) {
      const candidate = new Date(`${form.nextVisitDate}T${nextVisitTime}:00`);
      if (
        !Number.isNaN(candidate.getTime()) &&
        candidate.getTime() <= Date.now()
      ) {
        setInlineError(
          "Keyingi ko‘rik sanasi va vaqti hozirgi vaqtdan KEYIN bo‘lishi kerak.",
        );
        return;
      }
    }

    const result = await onSubmit({
      appointmentId: appointment?._id,
      diagnosis: form.diagnosis.trim(),
      procedures: (form.procedures || "").trim(),
      nextStep: (form.nextStep || "").trim(),
      nextVisitDate: form.nextVisitDate || "",
      nextVisitTime,
      amount: amountNum,
      paidNow: paidNum,
      xrays,
    });

    if (result?.ok === false) {
      setInlineError(result.message || "Xatolik yuz berdi");
      return;
    }
  };

  const patientObj = appointment?.userData || appointment?.userId || {};
  const headerName = patientObj?.name || "Bemor";
  const headerPhone = patientObj?.phone || "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-primary">
              Checkout (Qabulni yakunlash)
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              👤 {headerName} {headerPhone ? `• ${headerPhone}` : ""}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {formatDMY(appointment?.slotDate)} •{" "}
              {formatTime24(appointment?.slotTime)}
            </p>
          </div>

          <button
            onClick={onClose}
            className="px-3 py-2 text-sm rounded-xl border hover:bg-gray-50"
          >
            Yopish
          </button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-3 space-y-4">
            <div>
              <label className="block text-sm font-medium">Diagnos *</label>
              <textarea
                name="diagnosis"
                value={form.diagnosis}
                onChange={handleChange}
                rows={3}
                className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              {!String(form.diagnosis || "").trim() && (
                <p className="text-xs text-red-600 mt-1">Diagnos majburiy</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium">
                Bajarilgan ishlar
              </label>
              <textarea
                name="procedures"
                value={form.procedures}
                onChange={handleChange}
                rows={2}
                className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Keyingi qadam</label>
              <textarea
                name="nextStep"
                value={form.nextStep}
                onChange={handleChange}
                rows={2}
                className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium">
                  Keyingi ko‘rik sanasi (ixtiyoriy)
                </label>
                <input
                  type="date"
                  name="nextVisitDate"
                  value={form.nextVisitDate}
                  onChange={handleChange}
                  min={todayStr}
                  className={`w-full border rounded-xl px-3 py-2 text-sm ${
                    nextVisitIncomplete ? "border-red-500" : ""
                  }`}
                />
              </div>

              <div>
                <label className="block text-sm font-medium">
                  Keyingi ko‘rik vaqti (ixtiyoriy, 24 soat)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  name="nextVisitTimeDigits"
                  value={form.nextVisitTimeDigits}
                  onChange={handleChange}
                  placeholder="Masalan: 1830"
                  className={`w-full border rounded-xl px-3 py-2 text-sm ${
                    nextVisitIncomplete || timeError ? "border-red-500" : ""
                  }`}
                />

                {timeError ? (
                  <p className="text-xs text-red-600 mt-1">{timeError}</p>
                ) : form.nextVisitTimeDigits ? (
                  <p className="text-xs text-gray-600 mt-1">
                    Ko‘rinishi:{" "}
                    <span className="font-semibold">
                      {timeDigitsToNormalized(form.nextVisitTimeDigits) ||
                        form.nextVisitTimeDigits}
                    </span>
                  </p>
                ) : null}

                {nextVisitIncomplete && !timeError && (
                  <p className="text-xs text-red-600 mt-1">
                    Sana va vaqt ikkalasi ham to‘ldirilishi kerak.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium">
                X-ray / rasm (ixtiyoriy)
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setXrays(Array.from(e.target.files || []))}
                className="w-full border rounded-xl px-3 py-2 text-sm"
              />
              {xrays.length > 0 && (
                <p className="text-xs text-gray-600 mt-1">
                  Tanlangan fayllar: {xrays.length}
                </p>
              )}
            </div>

            {inlineError && (
              <div className="border border-red-200 bg-red-50 text-red-700 rounded-xl px-3 py-2 text-sm">
                {inlineError}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <div className="border rounded-2xl p-4 bg-gray-50">
              <h3 className="font-semibold text-sm mb-3">
                To‘lov ma’lumotlari
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium">
                    Umumiy narx *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    className="w-full border rounded-xl px-3 py-2 text-sm bg-white"
                    placeholder="Masalan: 150000"
                  />
                  {digitsOnly(form.amount) === "" && (
                    <p className="text-xs text-red-600 mt-1">
                      Umumiy narx majburiy
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium">
                    Hozir olingan (ixtiyoriy)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    name="paidNow"
                    value={form.paidNow}
                    onChange={handleChange}
                    className="w-full border rounded-xl px-3 py-2 text-sm bg-white"
                    placeholder="Masalan: 50000"
                  />
                </div>

                {paidNum > amountNum && (
                  <p className="text-xs text-red-600 font-semibold">
                    Hozir olingan summa umumiy narxdan katta bo‘lishi mumkin
                    emas
                  </p>
                )}

                <div className="pt-2 border-t space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Umumiy</span>
                    <span className="font-semibold">
                      {formatMoney(amountNum)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Hozir</span>
                    <span className="font-semibold text-green-700">
                      {formatMoney(paidNum)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Qarz</span>
                    <span className="font-semibold text-red-600">
                      {formatMoney(remaining)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2 justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl border hover:bg-white text-sm"
              >
                Bekor qilish
              </button>
              <button
                onClick={handleSubmit}
                disabled={invalid}
                className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold disabled:opacity-60"
              >
                Saqlash
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DentistAppointments = () => {
  const {
    backendUrl,
    dToken,
    profile,
    appointments,
    loadAppointments,
    checkoutVisit,
    payAppointmentDebt,
    lookupPatient,
    assignWalkIn,
  } = useContext(DentistContext);

  const [walkInOpen, setWalkInOpen] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedPatientId = searchParams.get("userId") || "";

  const [filter, setFilter] = useState("ALL");
  const [customDate, setCustomDate] = useState("");
  const [search, setSearch] = useState("");

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeAppointment, setActiveAppointment] = useState(null);

  const [payOpen, setPayOpen] = useState(false);
  const [payAppointment, setPayAppointment] = useState(null);

  const [live, setLive] = useState({
    state: "AVAILABLE",
    currentAppointmentId: null,
    lastFinishedAt: 0,
    next: null,
  });

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (!dToken) return;
    loadAppointments();
  }, [dToken]); 

  useEffect(() => {
    if (!dToken) return;

    const loadWork = async () => {
      try {
        const res = await fetch(`${backendUrl}/api/dentist/work-status`, {
          headers: { dtoken: dToken },
        });
        const data = await res.json().catch(() => null);
        if (data?.success) {
          setLive((p) => ({
            ...p,
            ...(data.status || {}),
            lastFinishedAt: Number(data.status?.lastFinishedAt || 0),
          }));
        }
      } catch {
        // ignore
      }
    };

    loadWork();
    const t = setInterval(loadWork, 15000);
    return () => clearInterval(t);
  }, [backendUrl, dToken]);

  const startWork = useCallback(
    async (appointmentId) => {
      if (!dToken) {
        alert("Token yo‘q. Qayta login qiling.");
        return;
      }

      try {
        const res = await fetch(`${backendUrl}/api/dentist/visit/start`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            dtoken: dToken,
          },
          body: JSON.stringify({ appointmentId }),
        });

        const data = await res.json().catch(() => null);

        if (!res.ok) {
          alert(data?.message || `Server xatoligi (${res.status})`);
          return;
        }

        if (!data?.success) {
          alert(data?.message || "Xatolik");
          return;
        }

        setLive((p) => ({
          ...p,
          state: "BUSY",
          currentAppointmentId: appointmentId,
        }));

        await loadAppointments();
      } catch {
        alert("Serverga ulanib bo‘lmadi (network xatosi)");
      }
    },
    [backendUrl, dToken, loadAppointments],
  );

  const filtered = useMemo(() => {
    let list = Array.isArray(appointments) ? [...appointments] : [];

    const withDerived = list.map((a) => ({
      a,
      derived: computeDerivedStatus({ a }),
    }));

    const pick = (pred) => withDerived.filter(pred).map((x) => x.a);

    if (filter === "TODAY") list = pick((x) => x.a.slotDate === today);
    else if (filter === "CANCELLED")
      list = pick((x) => x.derived.key === "CANCELLED");
    else if (filter === "MISSED")
      list = pick((x) => x.derived.key === "MISSED");
    else if (filter === "DONE") list = pick((x) => x.derived.key === "DONE");
    else if (filter === "PAID")
      list = pick((x) => {
        const a = x.a;
        if (x.derived.key !== "DONE") return false;
        const paid = Number(a.financial?.paidAmount || 0);
        return paid > 0;
      });
    else if (filter === "DEBT")
      list = pick((x) => {
        const a = x.a;
        if (x.derived.key === "CANCELLED") return false;
        return getDebt(a) > 0;
      });
    else if (filter === "PENDING")
      list = pick(
        (x) => x.derived.key === "WAITING" || x.derived.key === "IN_PROGRESS",
      );
    else list = withDerived.map((x) => x.a);

    if (selectedPatientId) {
      list = list.filter(
        (a) => String(a.userId?._id || a.userId) === String(selectedPatientId),
      );
    }

    if (customDate) list = list.filter((a) => a.slotDate === customDate);

       if (search.trim()) {
         const term = search.toLowerCase();
         const digits = term.replace(/\D/g, "");
         const normTerm = normalizeUzText(term);

         list = list.filter((a) => {
           const patientObj = a.userData || a.userId || {};
           const rawName = patientObj?.name || "";
           const nameLc = rawName.toLowerCase();
           const nameNorm = normalizeUzText(rawName);
           const phone = (patientObj?.phone || "").replace(/\D/g, "");

           return (
             nameLc.includes(term) ||
             (normTerm && nameNorm.includes(normTerm)) ||
             (digits && phone.includes(digits))
           );
         });
       }

    return list;
  }, [appointments, filter, customDate, search, today, selectedPatientId]);

const {
  groups: grouped,
  page,
  totalPages,
  nextPage,
  prevPage,
  resetPage,
} = useAppointmentsDayPagination({
  list: filtered,
  todayYMD: today, 
  perPageDays: 3,
  pinInProgress: true,
  getStatus: (a) => a?.status,
  getDate: (a) => a?.slotDate,
  getTime: (a) => a?.slotTime,
  sortItems: (a, b) => {
    const ac = a?.cancelled || a?.status === "CANCELLED";
    const bc = b?.cancelled || b?.status === "CANCELLED";
    if (ac && !bc) return -1;
    if (!ac && bc) return 1;
    return String(a?.slotTime || "").localeCompare(String(b?.slotTime || ""));
  },
});

  const submitCheckout = async (payload) => {
    const res = await checkoutVisit(payload);
    if (res?.ok === false)
      return { ok: false, message: res.message || "Xatolik" };
    setCheckoutOpen(false);
    setActiveAppointment(null);
    await loadAppointments();
    return { ok: true };
  };

  const submitPayIn = async ({ appointmentId, payAmount }) => {
    if (typeof payAppointmentDebt !== "function") {
      return { ok: false, message: "payAppointmentDebt() topilmadi" };
    }
    const res = await payAppointmentDebt({ appointmentId, payAmount });
    if (res?.ok === false)
      return { ok: false, message: res.message || "Xatolik" };
    await loadAppointments();
    return { ok: true };
  };

  const clearPatientFilter = () => setSearchParams({});

  const countAll = appointments?.length || 0;
  const countFiltered = filtered.length;

  const totalDebt = useMemo(() => {
    return filtered.reduce((sum, a) => sum + getDebt(a), 0);
  }, [filtered]);

  useEffect(() => {
    resetPage();
  }, [filter, customDate, search, selectedPatientId]);

  return (
    <main className="w-full flex justify-center px-4 py-6">
      <section className="w-full max-w-7xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">
              Mening uchrashuvlarim
            </h1>

            <button
              type="button"
              onClick={() => setWalkInOpen(true)}
              className={`mt-2 text-xs sm:text-sm px-3 py-2 rounded-xl font-medium ${
                live.state === "BUSY"
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "bg-primary text-white hover:opacity-90"
              }`}
            >
              Jonli qo‘shish
            </button>

            <p className="text-sm text-gray-500 mt-2">
              Ko‘rsatilmoqda:{" "}
              <span className="font-semibold">{countFiltered}</span> /{" "}
              {countAll}
              {"  "}•{"  "}
              <span className="text-red-600 font-semibold">
                Umumiy qarz: {formatMoney(totalDebt)}
              </span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Live holat:{" "}
              <span className="font-semibold">
                {live.state === "BUSY" ? "BAND" : "BO‘SH"}
              </span>
            </p>
          </div>

          {selectedPatientId && (
            <button
              type="button"
              onClick={clearPatientFilter}
              className="text-xs sm:text-sm px-3 py-2 rounded-xl border hover:bg-gray-50 w-fit"
            >
              Barcha bemorlar
            </button>
          )}
        </div>

        <div className="bg-white border rounded-2xl p-4 shadow-sm">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
            <div className="flex flex-wrap gap-2">
              {[
                ["ALL", "Barchasi"],
                ["TODAY", "Bugun"],
                ["PENDING", "Kutilmoqda"],
                ["DONE", "Ko‘rilgan"],
                ["PAID", "To‘langan"],
                ["DEBT", "Qarz"],
                ["MISSED", "Kelmagan"],
                ["CANCELLED", "Bekor qilingan"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    setFilter(key);
                    if (key === "TODAY") setCustomDate(today);
                    else setCustomDate("");
                  }}
                  className={`px-3 py-2 rounded-full text-sm font-medium border transition ${
                    filter === key
                      ? "bg-primary text-white border-primary"
                      : "bg-gray-50 hover:bg-gray-100"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 lg:ml-auto">
              <input
                type="date"
                className="border rounded-xl px-3 py-2 text-sm"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
              <input
                className="border rounded-xl px-3 py-2 text-sm w-full sm:w-80"
                placeholder="Qidirish (ism / telefon)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-sm text-gray-600">
            Sahifa: <b>{page}</b> / {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              onClick={prevPage}
              disabled={page <= 1}
              className="px-3 py-2 rounded-xl border text-sm disabled:opacity-50"
            >
              ⬅ Oldingi
            </button>
            <button
              onClick={nextPage}
              disabled={page >= totalPages}
              className="px-3 py-2 rounded-xl border text-sm disabled:opacity-50"
            >
              Keyingi ➡
            </button>
          </div>
        </div>

        {countFiltered === 0 ? (
          <div className="bg-white border rounded-2xl p-10 text-center text-gray-500">
            Uchrashuvlar topilmadi
          </div>
        ) : (
          <section className="space-y-6">
            {grouped.map((g) => (
              <div key={g.date} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm sm:text-base font-semibold text-gray-700">
                    {g.date === "IN_PROGRESS"
                      ? "Qabul qilinmoqda"
                      : formatWeekdayDMY(g.date)}
                  </h2>
                  <span className="text-xs text-gray-500">
                    {g.items.length} ta
                  </span>
                </div>

                <div className="grid gap-3">
                  {g.items.map((a) => {
                    const derived = computeDerivedStatus({ a });
                    const [statusLabelText, statusCls] = statusBadge(
                      derived,
                      a,
                    );
                    const [fromLabel, fromBadge] = createdFromLabel(
                      a.createdFrom,
                    );

                    const fin = a.financial || null;
                    const debt = getDebt(a);

                    const isCancelled = derived.key === "CANCELLED";
                    const dentistBusy = live.state === "BUSY";
                    const isNext =
                      live?.state === "AVAILABLE" &&
                      live?.next &&
                      String(live.next.appointmentId) === String(a._id);

                    const nextMinutes =
                      isNext && typeof live.next?.minutesLeft === "number"
                        ? live.next.minutesLeft
                        : null;

                    const canStart =
                      !isCancelled &&
                      a.status === "WAITING" &&
                      (!dentistBusy ||
                        String(live.currentAppointmentId) === String(a._id));

                    const canCheckout =
                      !isCancelled && a.status === "IN_PROGRESS";

                    const canPay = !isCancelled && debt > 0;

                    const patientObj = a.userData || a.userId || {};
                    const patientName = patientObj?.name || "Noma’lum bemor";
                    const patientPhone = patientObj?.phone || "Telefon yo‘q";

                    return (
                      <article
                        key={a._id}
                        className="bg-white border rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow transition"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex items-start gap-3">
                              <div className="min-w-0">
                                <p className="font-semibold text-gray-900 truncate">
                                  {patientName}
                                </p>
                                <p className="text-sm text-gray-500 truncate">
                                  {patientPhone}
                                </p>

                                <div className="mt-2 flex flex-wrap gap-2 items-center">
                                  <span
                                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs ring-1 ${statusCls}`}
                                  >
                                    {statusLabelText}
                                  </span>

                                  {nextMinutes !== null && (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-gray-50 text-gray-700 ring-1 ring-gray-200">
                                      ⏳ {nextMinutes} daqiqa qoldi
                                    </span>
                                  )}

                                  {dentistBusy && a.status === "WAITING" && (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-gray-50 text-gray-700 ring-1 ring-gray-200">
                                      Hozir band — navbat kutmoqda
                                    </span>
                                  )}

                                  <span
                                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs ${fromBadge}`}
                                  >
                                    {fromLabel}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                              <div className="bg-gray-50 rounded-xl p-3">
                                <p className="text-xs text-gray-500">Vaqt</p>
                                <p className="font-semibold">
                                  {formatTime24(a.slotTime)}
                                </p>
                              </div>
                              <div className="bg-gray-50 rounded-xl p-3">
                                <p className="text-xs text-gray-500">Narx</p>
                                <p className="font-semibold">
                                  {fin ? formatMoney(fin.amount) : "—"}
                                </p>
                              </div>
                              <div className="bg-gray-50 rounded-xl p-3">
                                <p className="text-xs text-gray-500">
                                  To‘langan
                                </p>
                                <p className="font-semibold text-green-700">
                                  {fin ? formatMoney(fin.paidAmount) : "—"}
                                </p>
                              </div>
                              <div className="bg-gray-50 rounded-xl p-3">
                                <p className="text-xs text-gray-500">Qarz</p>
                                <p className="font-semibold text-red-600">
                                  {fin ? formatMoney(debt) : "—"}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex sm:flex-col gap-2 sm:items-end">
                            {canStart && (
                              <button
                                onClick={() => startWork(a._id)}
                                className="px-4 py-2 rounded-xl bg-green-600 text-white text-sm font-semibold hover:opacity-90"
                              >
                                Ishni boshladim
                              </button>
                            )}

                            {!canStart &&
                              a.status === "WAITING" &&
                              !isCancelled && (
                                <button
                                  disabled
                                  className="px-4 py-2 rounded-xl bg-gray-200 text-gray-600 text-sm font-semibold cursor-not-allowed"
                                  title={
                                    dentistBusy
                                      ? "Dentist hozir band"
                                      : "Hozircha boshlash mumkin emas"
                                  }
                                >
                                  Ishni boshladim
                                </button>
                              )}

                            {canCheckout && (
                              <button
                                onClick={() => {
                                  setActiveAppointment(a);
                                  setCheckoutOpen(true);
                                }}
                                className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:opacity-90"
                              >
                                Checkout
                              </button>
                            )}

                            {canPay && (
                              <button
                                onClick={() => {
                                  setPayAppointment(a);
                                  setPayOpen(true);
                                }}
                                className="px-4 py-2 rounded-xl border text-sm hover:bg-gray-50"
                              >
                                To‘lov qo‘shish
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                navigator.clipboard?.writeText(
                                  patientObj?.phone || "",
                                )
                              }
                              className="px-4 py-2 rounded-xl border text-sm hover:bg-gray-50"
                            >
                              Telefonni nusxa olish
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        )}
      </section>

      <CheckoutModal
        open={checkoutOpen}
        appointment={activeAppointment}
        onClose={() => {
          setCheckoutOpen(false);
          setActiveAppointment(null);
        }}
        onSubmit={submitCheckout}
      />

      <PayInModal
        open={payOpen}
        appointment={payAppointment}
        onClose={() => {
          setPayOpen(false);
          setPayAppointment(null);
        }}
        onSubmitPay={submitPayIn}
      />
      {walkInOpen && (
        <WalkInModal
          dentist={{ name: profile?.name || "Stomatolog" }}
          isBusy={live.state === "BUSY"}
          onClose={() => setWalkInOpen(false)}
          lookupPatientFn={lookupPatient}
          onSubmit={async (payload) => {
            const res = await assignWalkIn(payload);
            if (!res?.success) return;
            setWalkInOpen(false);
            await loadAppointments();
          }}
        />
      )}
    </main>
  );
};

export default DentistAppointments;
