import { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { DentistContext } from "../../context/DentistContext";
import PatientModal from "../../components/PatientModal";
import { formatAnyDateTimeDMY } from "../../utils/date";
import profilePic from "../../assets/profile_pic.png";
import { normalizeText } from "../../utils/text";

const toImgUrl = (backendUrl, img) => {
  const s = String(img || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("/")) return backendUrl + s;
  return backendUrl + "/" + s;
};

const DentistPatients = () => {
  const { backendUrl, dToken, patients, loadPatients } =
    useContext(DentistContext);

  const [search, setSearch] = useState("");
  const [loadingPatient, setLoadingPatient] = useState(false);

  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);

  useEffect(() => {
    if (dToken) loadPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dToken]);

  const filtered = useMemo(() => {
    const list = Array.isArray(patients) ? patients : [];
    const term = search.trim().toLowerCase();
    if (!term) return list;

    const digits = term.replace(/\D/g, "");
    const normTerm = normalizeText(term);

    return list.filter((p) => {
      const rawName = p?.name || "";
      const nameLc = rawName.toLowerCase();
      const nameNorm = normalizeText(rawName);
      const phone = String(p?.phone || "").replace(/\D/g, "");

      return (
        nameLc.includes(term) ||
        (normTerm && nameNorm.includes(normTerm)) ||
        (digits && phone.includes(digits))
      );
    });
  }, [patients, search]);

  const formatMoney = (val) => {
    const n = Number(val || 0);
    return `${n.toLocaleString()} so‘m`;
  };

  const openPatient = async (userId) => {
    if (!userId || !dToken) return;

    setLoadingPatient(true);
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/dentist/patient-history/${userId}`,
        { headers: { dtoken: dToken } },
      );

      if (!data?.success) return;

      setSelectedPatient({
        patient: data.patient,
        totals: data.totals || { totalDebt: 0, totalAmount: 0, totalPaid: 0 },
        history: Array.isArray(data.history) ? data.history : [],
      });

      setPatientModalOpen(true);
    } finally {
      setLoadingPatient(false);
    }
  };

  return (
    <main className="w-full flex justify-center px-4 py-6">
      <section className="w-full max-w-7xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">
              Bemorlar
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Faqat <span className="font-semibold">mening bemorlarim</span>{" "}
              ko‘rsatiladi.
            </p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Qidirish: ism / telefon..."
              className="w-full sm:w-80 border rounded-2xl px-4 py-2.5 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Link
              to="/dentist-patients/create"
              className="bg-primary text-white px-4 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap"
            >
              + Bemor
            </Link>
          </div>
        </div>
        <div className="bg-white border rounded-2xl shadow-sm">
          <div className="p-4 sm:p-5 border-b flex items-center justify-between">
            <p className="font-semibold text-gray-800">
              Ro‘yxat: <span className="text-primary">{filtered.length}</span>
            </p>
            {loadingPatient && (
              <span className="text-xs text-gray-500">Yuklanmoqda...</span>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              Hozircha bemorlar topilmadi
            </div>
          ) : (
            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((p) => {
                const lastVisit =
                  p.lastVisitAt || p.lastVisitDate || p.updatedAt || null;
                return (
                  <button
                    key={p.userId || p._id}
                    type="button"
                    onClick={() => openPatient(p.userId)}
                    className="group bg-white border rounded-2xl p-5 text-left shadow-sm hover:shadow-md hover:border-primary/60 transition"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={toImgUrl(backendUrl, p.image) || profilePic}
                        onError={(e) => (e.currentTarget.src = profilePic)}
                        className="w-12 h-12 rounded-full object-cover border"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate group-hover:text-primary">
                          {p.name || "Noma’lum bemor"}
                        </p>
                        <p className="text-sm text-gray-600 truncate">
                          {p.phone || "Telefon yo‘q"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500">Oxirgi tashrif</p>
                        <p className="text-sm font-semibold text-gray-800">
                          {lastVisit ? formatAnyDateTimeDMY(lastVisit) : "—"}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500">Umumiy qarz</p>
                        <p className="text-sm font-bold text-red-600">
                          {formatMoney(p.totalDebt)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs text-gray-400">
                        Batafsil ko‘rish
                      </span>
                      <span className="text-xs font-semibold text-primary">
                        Ochish →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <PatientModal
        open={patientModalOpen}
        onClose={() => {
          setPatientModalOpen(false);
          setSelectedPatient(null);
        }}
        data={selectedPatient}
        backendUrl={backendUrl}
      />
    </main>
  );
};

export default DentistPatients;
