import { useEffect, useState } from "react";
import { formatDMY, formatDateTimeDMY, formatDateTimeISO } from "../utils/date";
import profilePic from "../assets/profile_pic.png";

const Info = ({ label, value }) => (
  <div>
    <p className="text-gray-500 text-xs">{label}</p>
    <p className="font-semibold text-sm break-words">{value || "—"}</p>
  </div>
);

const SecureImage = ({ url, token, alt, onClick }) => {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let objectUrl = null;

    const loadImage = async () => {
      try {
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) throw new Error("Image load failed");

        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      } catch (err) {
        console.error("XRAY load error:", err);
      }
    };

    loadImage();

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, token]);

  if (!src) return null;

  return (
    <img
      src={src}
      alt={alt}
      onClick={() => onClick?.(src)}
      className="h-24 w-full object-cover rounded-lg border cursor-pointer hover:opacity-80"
    />
  );
};

const PaymentStatusBadge = ({ status }) => {
  const map = {
    PAID: { label: "To‘langan", cls: "bg-green-100 text-green-700" },
    PARTIAL: { label: "Qisman", cls: "bg-yellow-100 text-yellow-700" },
    UNPAID: { label: "To‘lanmagan", cls: "bg-red-100 text-red-700" },
  };

  const s = map[status] || map.UNPAID;

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
};

const PatientModal = ({ open, onClose, data, backendUrl }) => {
  const [xrayOpen, setXrayOpen] = useState(false);
  const [activeXray, setActiveXray] = useState(null);

  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape") {
        if (xrayOpen) {
          setXrayOpen(false);
          setActiveXray(null);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [xrayOpen, onClose]);

  if (!open || !data) return null;

  const { patient, totals, history } = data;

const getFlags = (a = {}) => {
  const status = String(a.status || "").toUpperCase();

  const cancelled = Boolean(
    a.cancelled || a.isCancelled || status === "CANCELLED",
  );
  const missed = Boolean(a.missed || a.isMissed || status === "MISSED");
  const done = Boolean(a.isDone || a.isVisited || status === "DONE");

  const booked = !cancelled;

  return { booked, done, cancelled, missed };
};

const stats = (Array.isArray(history) ? history : []).reduce(
  (acc, row) => {
    const a = row?.appointment || {};
    const f = getFlags(a);

    if (f.booked) acc.booked += 1;
    if (f.done) acc.visited += 1;
    if (f.cancelled) acc.cancelled += 1;
    if (f.missed) acc.missed += 1;

    return acc;
  },
  { booked: 0, visited: 0, cancelled: 0, missed: 0 },
);


  const patientImg = patient?.image
    ? patient.image.startsWith("http")
      ? patient.image
      : backendUrl + patient.image
    : profilePic;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />

      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div
          className="bg-white w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6 border-b flex justify-between items-center">
            <div className="flex items-center gap-4">
              <img
                src={patientImg}
                alt={patient.name}
                onClick={() => {
                  setActiveXray(patientImg);
                  setXrayOpen(true);
                }}
                className="w-16 h-16 rounded-full border object-cover cursor-pointer hover:opacity-80"
                onError={(e) => {
                  e.currentTarget.src = profilePic;
                }}
              />
              <div>
                <h2 className="text-xl font-bold">
                  {patient.patientId} — {patient.name}
                </h2>
                <p className="text-sm text-gray-600">
                  {patient.phone} · {patient.email || "Email yo‘q"}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm font-medium"
            >
              Yopish
            </button>
          </div>
          <div className="p-6 space-y-6">
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Info label="Bemor ID" value={patient.patientId} />
              <Info label="Jinsi" value={patient.gender} />
              <Info label="Tug‘ilgan sana" value={formatDMY(patient.DOB)} />
              <Info
                label="Ro‘yxatdan o‘tgan"
                value={formatDMY(patient.createdAt)}
              />
              <Info label="Telefon" value={patient.phone} />
              <Info label="Email" value={patient.email || "—"} />
              <Info
                label="Manzil"
                value={
                  [
                    patient.address?.line1,
                    patient.address?.line2,
                    patient.address?.city,
                    patient.address?.country,
                  ]
                    .filter(Boolean)
                    .join(", ") || "—"
                }
              />
            </section>
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatBox label="Kelgan" value={stats.visited} color="green" />
              <StatBox
                label="Bron qilingan"
                value={stats.booked}
                color="blue"
              />
              <StatBox
                label="Bekor qilingan"
                value={stats.cancelled}
                color="yellow"
              />
              <StatBox label="Kelmagan" value={stats.missed} color="red" />
            </section>
            <section className="bg-gray-50 p-4 rounded-xl flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="text-sm text-gray-500">Umumiy qarz</p>
                <p className="text-2xl font-bold text-red-600">
                  {totals.totalDebt.toLocaleString()} so‘m
                </p>
              </div>
              <div className="text-sm text-gray-600">
                Jami: {totals.totalAmount.toLocaleString()} · To‘langan:{" "}
                {totals.totalPaid.toLocaleString()}
              </div>
            </section>
            <section>
              <h3 className="font-semibold text-lg mb-3">
                Qabul va davolash tarixi
              </h3>
              <div className="space-y-4">
                {history.map((row) => {
                  const a = row.appointment;
                  const t = row.treatment;

                  return (
                    <details
                      key={a._id}
                      className="border rounded-xl p-4 bg-white"
                    >
                      <summary className="font-semibold cursor-pointer text-primary">
                        {formatDateTimeDMY(a.slotDate, a.slotTime)} ·{" "}
                        {row.dentistData?.name || "Stomatolog"}
                      </summary>
                      {t && (
                        <div className="mt-4 space-y-4 text-sm">
                          <div className="space-y-1">
                            <p>
                              <b>Diagnos:</b> {t.diagnosis || "—"}
                            </p>
                            <p>
                              <b>Muolajalar:</b> {t.procedures || "—"}
                            </p>
                            <p>
                              <b>Keyingi reja:</b> {t.nextStep || "—"}
                            </p>
                            {t.nextVisitDate && (
                              <p>
                                <b>Keyingi qabul:</b>{" "}
                                {formatDateTimeDMY(
                                  t.nextVisitDate,
                                  t.nextVisitTime,
                                )}
                              </p>
                            )}
                          </div>
                          <div className="bg-gray-50 rounded-lg p-3 space-y-1">
                            <p>
                              <b>Qabul summasi:</b> {t.amount.toLocaleString()}{" "}
                              so‘m
                            </p>
                            <p>
                              <b>To‘langan:</b> {t.paidAmount.toLocaleString()}{" "}
                              so‘m
                            </p>
                            <p>
                              <b>Qolgan qarz:</b>{" "}
                              {(t.amount - t.paidAmount).toLocaleString()} so‘m
                            </p>
                            <p>
                              <b>Status:</b>{" "}
                              <PaymentStatusBadge status={t.paymentStatus} />
                            </p>
                            {t.createdAt && (
                              <p className="text-xs text-gray-500">
                                Yaratilgan: {formatDateTimeISO(t.createdAt)}
                              </p>
                            )}
                          </div>

                          {Array.isArray(t.payments) &&
                            t.payments.length > 0 && (
                              <div className="space-y-2">
                                <b>To‘lovlar:</b>
                                {t.payments.map((p, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center justify-between bg-gray-50 p-2 rounded-md"
                                  >
                                    <div>
                                      <p className="font-semibold">
                                        {p.amount.toLocaleString()} so‘m
                                      </p>
                                      <p className="text-xs text-gray-500">
                                        {formatDateTimeISO(p.paidAt)}
                                      </p>
                                    </div>
                                    <span className="text-[10px] text-gray-500">
                                      {p.method || "CASH"}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                          {Array.isArray(t.xrays) && t.xrays.length > 0 && (
                            <div>
                              <b>Rentgenlar:</b>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                                {t.xrays.map((x) => {
                                  const token =
                                    localStorage.getItem("aToken") ||
                                    localStorage.getItem("dToken") ||
                                    localStorage.getItem("uToken") ||
                                    "";

                                  const url = `${backendUrl}/api/files/xray/${t._id}/${x._id}`;

                                  return (
                                    <SecureImage
                                      key={String(x._id)}
                                      url={url}
                                      token={token}
                                      alt={x.originalName || "xray"}
                                      onClick={(blobUrl) => {
                                        setActiveXray(blobUrl);
                                        setXrayOpen(true);
                                      }}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </details>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>

      {xrayOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/80 z-[60]"
            onClick={() => {
              setXrayOpen(false);
              setActiveXray(null);
            }}
          />
          <div className="fixed inset-0 z-[70] flex items-center justify-center">
            <img
              src={activeXray}
              className="max-w-[95vw] max-h-[95vh] rounded-xl shadow-2xl"
            />
          </div>
        </>
      )}
    </>
  );
};

const StatBox = ({ label, value, color }) => {
  const map = {
    green: {
      box: "bg-green-50",
      text: "text-green-700",
      val: "text-green-800",
    },
    blue: { box: "bg-blue-50", text: "text-blue-700", val: "text-blue-800" },
    yellow: {
      box: "bg-yellow-50",
      text: "text-yellow-700",
      val: "text-yellow-800",
    },
    red: { box: "bg-red-50", text: "text-red-700", val: "text-red-800" },
  };
  const c = map[color] || map.blue;

  return (
    <div className={`${c.box} p-4 rounded-xl text-center`}>
      <p className={`text-xs ${c.text}`}>{label}</p>
      <p className={`text-2xl font-bold ${c.val}`}>{value}</p>
    </div>
  );
};


export default PatientModal;