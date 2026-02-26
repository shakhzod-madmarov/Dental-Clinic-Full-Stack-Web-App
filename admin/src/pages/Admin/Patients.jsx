import { useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { AdminContext } from "../../context/AdminContext";
import PatientModal from "../../components/PatientModal";
import { formatDateTimeISO } from "../../utils/date";
import profilePic from "../../assets/profile_pic.png";
import { normalizeText } from "../../utils/text";

const digitsOnly = (v) => String(v ?? "").replace(/\D/g, "");
const fmtMoney = (n) => Number(n || 0).toLocaleString("uz-UZ");

const Patients = () => {
  const { backendUrl, aToken } = useContext(AdminContext);
  const authHeader = { headers: { atoken: aToken } };

  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [loading, setLoading] = useState(true);

  const loadPatients = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(
        `${backendUrl}/api/admin/patients`,
        authHeader,
      );

      if (!data?.success) {
        toast.error(data?.message || "Xatolik");
        return;
      }

      setPatients(data.patients || []);
    } catch {
      toast.error("Bemorlar ro‘yxatini yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };

  const openPatient = async (p) => {
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/admin/patients/${p._id}`,
        authHeader,
      );

      if (!data?.success) {
        toast.error(data?.message || "Xatolik");
        return;
      }

      setSelectedPatient(data);
      setModalOpen(true);
    } catch {
      toast.error("Bemor maʼlumotlarini yuklashda xatolik");
    }
  };

  useEffect(() => {
    if (aToken) loadPatients();
  }, [aToken]);

  const filtered = useMemo(() => {
    if (!search.trim()) return patients;

    const term = search.toLowerCase();
    const dig = digitsOnly(term);
    const normTerm = normalizeText(term);

    return patients.filter((p) => {
      const rawName = p.name || "";
      const rawPid = p.patientId || "";
      const name = rawName.toLowerCase();
      const pid = rawPid.toLowerCase();
      const phone = digitsOnly(p.phone || "");

      const nameNorm = normalizeText(rawName);
      const pidNorm = normalizeText(rawPid);

      return (
        name.includes(term) ||
        pid.includes(term) ||
        (normTerm && nameNorm.includes(normTerm)) ||
        (normTerm && pidNorm.includes(normTerm)) ||
        (dig && phone.includes(dig))
      );
    });
  }, [patients, search]);

  return (
    <main className="w-full p-6 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col sm:flex-row sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-primary">Bemorlar</h1>
            <p className="text-sm text-gray-600">
              Admin faqat ko‘radi. Tahrirlash mumkin emas.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              className="border rounded-lg px-4 py-2 text-sm w-72"
              placeholder="Qidirish: B-ID, ism yoki telefon"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Link
              to="/admin-patients/create"
              className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              + Bemor
            </Link>
          </div>
        </header>
        <div className="bg-white rounded-2xl shadow divide-y">
          {loading ? (
            <p className="p-6 text-gray-500">Yuklanmoqda...</p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-gray-500">Bemor topilmadi</p>
          ) : (
            filtered.map((p) => (
              <button
                key={p._id}
                onClick={() => openPatient(p)}
                className="w-full flex items-center gap-4 p-4 hover:bg-primary/5 transition text-left"
              >
                <img
                  src={p.image ? `${backendUrl}${p.image}` : profilePic}
                  alt={p.name}
                  className="w-12 h-12 rounded-full object-cover border"
                  onError={(e) => {
                    e.currentTarget.src = profilePic;
                  }}
                />
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">
                    {p.patientId} — {p.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {p.phone || "Telefon yo‘q"}
                    {p.lastVisit && (
                      <>
                        {" "}
                        · Oxirgi kelish:{" "}
                        <span className="font-medium">
                          {formatDateTimeISO(p.lastVisit)}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Qarz</p>
                  <p className="font-bold text-red-600">
                    {fmtMoney(p.totalDebt)} so‘m
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
      
      <PatientModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        data={selectedPatient}
        backendUrl={backendUrl}
      />
    </main>
  );
};

export default Patients;
