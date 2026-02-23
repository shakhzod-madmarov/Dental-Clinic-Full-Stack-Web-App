import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import { formatDMY, formatDateTimeISO } from "../utils/date";

const badgeClass = (status) => {
  switch (status) {
    case "PAID":
      return "bg-green-100 text-green-700";
    case "PARTIAL":
      return "bg-green-100 text-green-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

const statusLabel = (status) => {
  switch (status) {
    case "PAID":
      return "To‘liq to‘langan";
    case "PARTIAL":
      return "To‘langan (qarz bor)";
    default:
      return "To‘lanmagan";
  }
};

const MyTreatments = () => {
  const { backendUrl, token } = useContext(AppContext);
  const [treatments, setTreatments] = useState([]);

  const load = async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/user/my-treatments`, {
        headers: { token },
      });

      if (data.success) setTreatments(data.treatments || []);
      else toast.error(data.message);
    } catch {
      toast.error("Davolash tarixini yuklashda xatolik");
    }
  };

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!treatments.length) {
    return (
      <main className="py-20 text-center text-gray-500">
        Hozircha davolash tarixi yo‘q
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-primary text-center mb-8">
        Davolash tarixi
      </h1>

      <div className="grid gap-6">
        {treatments.map((t) => {
          const total = Number(t.amount || 0);
          const paid = Number(t.paidAmount || 0);
          const debt = t.debt ?? Math.max(0, total - paid);

          return (
            <section
              key={t._id}
              className="bg-white border rounded-xl p-6 shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-semibold">👨‍⚕️ {t.dentistId?.name}</p>
                  <p className="text-sm text-gray-500">
                    📅 {formatDMY(t.appointmentId?.slotDate)} | ⏰{" "}
                    {t.appointmentId?.slotTime}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Oxirgi to‘lov:{" "}
                    <span className="font-medium">
                      {formatDateTimeISO(t.lastPaidAt)}
                    </span>
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${badgeClass(t.paymentStatus)}`}
                >
                  {statusLabel(t.paymentStatus)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-sm">
                <div>
                  <p className="text-gray-500">Umumiy narx</p>
                  <p className="font-semibold">{total.toLocaleString()} so‘m</p>
                </div>
                <div>
                  <p className="text-gray-500">To‘langan</p>
                  <p className="font-semibold">{paid.toLocaleString()} so‘m</p>
                </div>
                <div>
                  <p className="text-gray-500">Qolgan qarz</p>
                  <p className="font-semibold text-red-600">
                    {Number(debt).toLocaleString()} so‘m
                  </p>
                </div>
              </div>

              {Array.isArray(t.payments) && t.payments.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm font-semibold text-gray-700 mb-2">
                    💳 To‘lovlar tarixi
                  </p>
                  <div className="space-y-2">
                    {t.payments.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2"
                      >
                        <span className="text-gray-600">
                          {formatDateTimeISO(p.paidAt)}
                        </span>
                        <span className="font-semibold text-green-700">
                          {Number(p.amount || 0).toLocaleString()} so‘m
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {(t.diagnosis ||
                t.procedures ||
                t.nextStep ||
                t.nextVisitDate) && (
                <div className="mt-4 space-y-3">
                  {t.diagnosis && (
                    <div>
                      <p className="text-gray-500 text-sm">Diagnos</p>
                      <p className="font-medium whitespace-pre-wrap">
                        {t.diagnosis}
                      </p>
                    </div>
                  )}
                  {t.procedures && (
                    <div>
                      <p className="text-gray-500 text-sm">Bajarilgan ishlar</p>
                      <p className="font-medium whitespace-pre-wrap">
                        {t.procedures}
                      </p>
                    </div>
                  )}
                  {t.nextStep && (
                    <div>
                      <p className="text-gray-500 text-sm">Keyingi qadam</p>
                      <p className="font-medium whitespace-pre-wrap">
                        {t.nextStep}
                      </p>
                    </div>
                  )}
                  {t.nextVisitDate && (
                    <p className="text-sm text-gray-700">
                      🗓️ Keyingi ko‘rik:{" "}
                      <span className="font-medium">
                        {formatDMY(t.nextVisitDate)}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
};

export default MyTreatments;
