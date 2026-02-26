import { useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { formatDMY, formatDateTimeISO } from "../../utils/date";
import { normalizeText } from "../../utils/text";

const digitsOnly = (v) => String(v ?? "").replace(/\D/g, "");

const fmtMoney = (n) => Number(n || 0).toLocaleString();

const PaymentBadge = ({ status }) => {
  const ps = status || "UNPAID";
  const cls =
    ps === "PAID"
      ? "bg-green-100 text-green-700"
      : ps === "PARTIAL"
        ? "bg-yellow-100 text-yellow-700"
        : "bg-gray-100 text-gray-700";

  const label =
    ps === "PAID"
      ? "To‘liq to‘langan"
      : ps === "PARTIAL"
        ? "To‘langan (qarz bor)"
        : "To‘lanmagan";

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
};

const Treatments = () => {
  const { backendUrl, aToken, confirmTreatmentPayment } =
    useContext(AdminContext);

  const [mode, setMode] = useState("REQUESTS");
  const [list, setList] = useState([]);
  const [pay, setPay] = useState({}); 
  const [note, setNote] = useState({}); 
  const [expanded, setExpanded] = useState({}); 
  const [search, setSearch] = useState("");

  const authHeader = { headers: { atoken: aToken } };

  const load = async () => {
    try {
      const url =
        mode === "REQUESTS"
          ? `${backendUrl}/api/admin/payment-requests`
          : `${backendUrl}/api/admin/pending-treatments`;

      const { data } = await axios.get(url, authHeader);

      if (!data?.success) {
        toast.error(data?.message || "Yuklashda xatolik");
        return;
      }

      const items = data.treatments || [];
      setList(items);

      setPay((prev) => {
        const next = { ...prev };
        for (const t of items) {
          const id = t._id;
          if (next[id] === undefined && Number(t.requestedPaidNow || 0) > 0) {
            next[id] = String(t.requestedPaidNow);
          }
        }
        return next;
      });
    } catch {
      toast.error("To‘lovlar ro‘yxatini yuklashda xatolik");
    }
  };

  useEffect(() => {
    if (aToken) load();
  }, [aToken, mode]);

  const filtered = useMemo(() => {
    if (!search.trim()) return list;

    const term = search.toLowerCase();
    const digits = digitsOnly(term);
    const normTerm = normalizeText(term);

    return list.filter((t) => {
      const rawPatient = t.userId?.name || "";
      const rawDentist = t.dentistId?.name || "";

      const patient = rawPatient.toLowerCase();
      const dentist = rawDentist.toLowerCase();
      const phone = digitsOnly(t.userId?.phone || "");

      const patientNorm = normalizeText(rawPatient);
      const dentistNorm = normalizeText(rawDentist);

      return (
        patient.includes(term) ||
        dentist.includes(term) ||
        (normTerm && patientNorm.includes(normTerm)) ||
        (normTerm && dentistNorm.includes(normTerm)) ||
        (digits && phone.includes(digits))
      );
    });
  }, [list, search]);

  const totals = useMemo(() => {
    const sumDebt = filtered.reduce(
      (s, t) =>
        s +
        Number(t.debt ?? Math.max(0, (t.amount || 0) - (t.paidAmount || 0))),
      0,
    );
    const sumReq = filtered.reduce(
      (s, t) => s + Number(t.requestedPaidNow || 0),
      0,
    );
    return { sumDebt, sumReq, count: filtered.length };
  }, [filtered]);

  const toggleExpand = (id) => {
    setExpanded((p) => ({ ...p, [id]: !p[id] }));
  };

  const confirm = async (t) => {
    const id = t._id;

    const total = Number(t.amount || 0);
    const paidAlready = Number(t.paidAmount || 0);
    const debt = t.debt ?? Math.max(0, total - paidAlready);
    const raw = pay[id];
    const hasInput = raw !== undefined && raw !== "";
    const value = hasInput ? Number(digitsOnly(raw) || 0) : undefined;

    if (hasInput && (Number.isNaN(value) || value <= 0)) {
      toast.error("To‘lov summasini kiriting");
      return;
    }
    if (value !== undefined && value > debt) {
      toast.error("To‘lov qarzdan katta bo‘lishi mumkin emas");
      return;
    }

    const payload = {};
    if (value !== undefined) payload.paidNow = value;
    if (note[id]?.trim()) payload.note = note[id].trim();

    const res = await confirmTreatmentPayment(id, payload);
    if (res?.ok) await load();
  };

  return (
    <main className="w-full p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">To‘lovlar</h1>
          <p className="text-sm text-gray-600">
            {mode === "Qarzlari bor barcha davolashlar"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className={`px-4 py-2 rounded-md text-sm border ${
              mode === "REQUESTS" ? "bg-primary text-white" : "bg-white"
            }`}
            onClick={() => setMode("REQUESTS")}
          >
            To'lov so'rovlari
          </button>
          <button
            className={`px-4 py-2 rounded-md text-sm border ${
              mode === "ALL" ? "bg-primary text-white" : "bg-white"
            }`}
            onClick={() => setMode("ALL")}
          >
            Barcha qarzlar
          </button>
        </div>
      </div>

      <div className="bg-white border rounded-xl p-4 shadow-sm mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <input
          className="border rounded-md px-3 py-2 text-sm w-full sm:w-96"
          placeholder="Qidirish: bemor / telefon / stomatolog"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="text-sm text-gray-700 flex flex-wrap gap-4">
          <span>
            <b>Jami:</b> {totals.count}
          </span>
          <span>
            <b>Jami qarz:</b> {fmtMoney(totals.sumDebt)} so‘m
          </span>
          {mode === "REQUESTS" && (
            <span>
              <b>Jami so‘rov:</b> {fmtMoney(totals.sumReq)} so‘m
            </span>
          )}
        </div>
      </div>
      {!filtered.length ? (
        <p className="text-gray-500">
          {mode === "REQUESTS"
            ? "Hozircha stomatologdan to'lov so'rovi yo‘q"
            : "Hozircha qarzdor davolash yo‘q"}
        </p>
      ) : (
        <div className="grid gap-4">
          {filtered.map((t) => {
            const id = t._id;
            const total = Number(t.amount || 0);
            const paidAlready = Number(t.paidAmount || 0);
            const debt = t.debt ?? Math.max(0, total - paidAlready);
            const hasReq = Number(t.requestedPaidNow || 0) > 0;
            const payments = Array.isArray(t.payments) ? t.payments : [];
            const lastPaidAt =
              t.lastPaidAt ||
              (payments.length ? payments[payments.length - 1]?.paidAt : null);
            const xrayUrl = (treatmentId, xray) => {
              const xid = xray?._id;
              if (!treatmentId || !xid) return "";
              return `${backendUrl}/api/files/xray/${treatmentId}/${xid}`;
            };

            return (
              <section
                key={id}
                className="bg-white border rounded-xl p-5 shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {t.userId?.name || "—"}{" "}
                      <span className="text-gray-500 font-normal">
                        — {t.userId?.phone || "—"}
                      </span>
                    </p>

                    <p className="text-sm text-gray-700">
                      {" "}
                      <span className="font-medium">
                        {t.dentistId?.name || "—"}
                      </span>
                    </p>

                    <p className="text-sm text-gray-700">
                      {formatDMY(t.appointmentId?.slotDate)} | ⏰{" "}
                      {t.appointmentId?.slotTime || "—"}
                    </p>
                    <p className="text-xs text-gray-500">
                      Davolash yaratilgan:{" "}
                      <span className="font-medium">
                        {formatDateTimeISO(t.createdAt)}
                      </span>{" "}
                      • Oxirgi to‘lov:{" "}
                      <span className="font-medium">
                        {formatDateTimeISO(lastPaidAt)}
                      </span>
                    </p>
                    {hasReq && (
                      <p className="text-sm text-blue-700 mt-2">
                         Dentist so‘rovi:{" "}
                        <span className="font-semibold">
                          {fmtMoney(t.requestedPaidNow)} so‘m
                        </span>{" "}
                        <span className="text-xs text-blue-600">
                          ({formatDateTimeISO(t.requestedPaidNowAt)})
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <PaymentBadge status={t.paymentStatus} />
                    <button
                      className="text-sm px-3 py-2 rounded-md border hover:bg-gray-50"
                      onClick={() => toggleExpand(id)}
                    >
                      {expanded[id] ? "Yopish" : "Batafsil"}
                    </button>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                  <p className="font-semibold">
                    Umumiy: {fmtMoney(total)} so‘m
                  </p>
                  <p className="text-green-700 font-semibold">
                    To‘langan: {fmtMoney(paidAlready)} so‘m
                  </p>
                  <p className="text-red-600 font-semibold">
                    Qarz: {fmtMoney(debt)} so‘m
                  </p>
                </div>
                <div className="mt-4 flex flex-col lg:flex-row lg:items-center gap-3">
                  <input
                    className="border rounded-md px-3 py-2 text-sm w-full lg:w-64"
                    placeholder={`To‘lov (max: ${fmtMoney(debt)})`}
                    value={pay[id] ?? ""}
                    onChange={(e) =>
                      setPay((p) => ({
                        ...p,
                        [id]: digitsOnly(e.target.value),
                      }))
                    }
                  />
                  <input
                    className="border rounded-md px-3 py-2 text-sm w-full lg:flex-1"
                    placeholder="Izoh (ixtiyoriy) — masalan: 'qarzning 2-qismi'"
                    value={note[id] ?? ""}
                    onChange={(e) =>
                      setNote((p) => ({ ...p, [id]: e.target.value }))
                    }
                  />
                  <button
                    className="bg-primary text-white px-5 py-2 rounded-md text-sm w-full lg:w-auto"
                    onClick={() => confirm(t)}
                  >
                    Tasdiqlash
                  </button>
                  <p className="text-xs text-gray-500">
                    * Sana/vaqt avtomatik saqlanadi
                  </p>
                </div>
                {expanded[id] && (
                  <div className="mt-5 border-t pt-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 mb-1">Diagnos</p>
                        <p className="text-sm font-medium whitespace-pre-wrap">
                          {t.diagnosis || "—"}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 mb-1">
                          Bajarilgan ishlar
                        </p>
                        <p className="text-sm font-medium whitespace-pre-wrap">
                          {t.procedures || "—"}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 mb-1">
                          Keyingi qadam
                        </p>
                        <p className="text-sm font-medium whitespace-pre-wrap">
                          {t.nextStep || "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Keyingi ko‘rik</p>
                        <p className="font-medium">
                          {t.nextVisitDate
                            ? `${formatDMY(t.nextVisitDate)} ${t.nextVisitTime || ""}`
                            : "—"}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500">
                          Next Appointment ID
                        </p>
                        <p className="font-medium break-all">
                          {t.nextAppointmentId || "—"}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Appointment ID</p>
                        <p className="font-medium break-all">
                          {t.appointmentId?._id || "—"}
                        </p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-700 mb-2">
                        X-ray / Rentgen rasmlari
                      </p>
                      {Array.isArray(t.xrays) && t.xrays.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {t.xrays.map((x, idx) => (
                            <a
                              key={idx}
                              href={xrayUrl(t._id, x)}
                              target="_blank"
                              rel="noreferrer"
                              className="block border rounded-lg overflow-hidden hover:shadow"
                            >
                              <ProtectedImage
                                url={`${backendUrl}/api/files/xray/${t._id}/${x._id}`}
                                token={aToken}
                                alt="xray"
                              />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">Rasm yo‘q</p>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-700 mb-2">
                        To‘lovlar tarixi
                      </p>
                      {payments.length ? (
                        <div className="space-y-2">
                          {payments.map((p, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2"
                            >
                              <span className="text-gray-600">
                                {formatDateTimeISO(p.paidAt)}
                              </span>
                              <span className="font-semibold text-green-700">
                                {fmtMoney(p.amount)} so‘m
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">
                          To‘lovlar tarixi yo‘q
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
};

export default Treatments;
