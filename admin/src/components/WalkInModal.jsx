import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { AdminContext } from "../context/AdminContext";
import { toast } from "react-toastify";

const digitsOnly = (v = "") => String(v).replace(/\D/g, "");

const formatPhone = (digits = "") => {
  let d = digitsOnly(digits);
  if (d.startsWith("998")) d = d.slice(3);

  const a = d.slice(0, 2);
  const b = d.slice(2, 5);
  const c = d.slice(5, 7);
  const e = d.slice(7, 9);

  let out = "+998";
  if (a) out += ` (${a}`;
  if (a.length === 2) out += ")";
  if (b) out += ` ${b}`;
  if (c) out += `-${c}`;
  if (e) out += `-${e}`;
  return out;
};

const normalizePhone = (digits = "") => {
  const d = digitsOnly(digits);
  if (d.length === 9) return "+998" + d;
  if (d.length === 12 && d.startsWith("998")) return "+" + d;
  return null;
};

const WalkInModal = ({
  dentist,
  isBusy,
  onClose,
  onSubmit,
  lookupPatientFn,
}) => {
  const adminCtx = useContext(AdminContext) || {};
  const lookupPatient = lookupPatientFn || adminCtx.lookupPatient;

  const modalRef = useRef(null);
  const nameTimer = useRef(null);

  const [patientId, setPatientId] = useState("");
  const [name, setName] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [note, setNote] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const cleanPatientId = useMemo(
    () => patientId.trim().toUpperCase(),
    [patientId],
  );

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onOverlayClick = (e) => {
    if (!modalRef.current.contains(e.target)) onClose();
  };

  const fillPatient = (p) => {
    setSelectedPatient(p);
    setPatientId(p.patientId || "");
    setName(p.name || "");
    setPhoneDigits(digitsOnly(p.phone || ""));
    setSuggestions([]);
  };

  const clearSelection = () => {
    if (selectedPatient) setSelectedPatient(null);
  };

  const searchByPatientId = async () => {
    if (!cleanPatientId) return;
    if (!lookupPatient) return toast.error("Bemor qidirish sozlanmagan");

    const res = await lookupPatient({ patientId: cleanPatientId });
    if (!res?.success) return toast.info("Bemor topilmadi");

    if (res.patient) fillPatient(res.patient);
  };

  const searchByPhone = async () => {
    const normalized = normalizePhone(phoneDigits);
    if (!normalized) return;
    if (!lookupPatient) return toast.error("Bemor qidirish sozlanmagan");

    const res = await lookupPatient({ phone: normalized });
    if (!res?.success) return toast.info("Bemor topilmadi");

    if (res.patient) fillPatient(res.patient);
  };

  useEffect(() => {
    clearTimeout(nameTimer.current);

    if (name.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    nameTimer.current = setTimeout(async () => {
      const res = await lookupPatient({ name: name.trim() });
      if (res?.success && Array.isArray(res.patients)) {
        setSuggestions(res.patients);
      } else {
        setSuggestions([]);
      }
    }, 300);

    return () => clearTimeout(nameTimer.current);
  }, [name, lookupPatient]);

  const submit = async () => {
    const phone = normalizePhone(phoneDigits);
    if (!phone || !name.trim()) {
      toast.error("Ism va telefon majburiy");
      return;
    }

    const result = await onSubmit({
      dentistID: dentist._id,
      patientId: selectedPatient?.patientId || cleanPatientId,
      phone,
      name: name.trim(),
      note: note.trim(),
      force: !!isBusy,
    });
    if (result?.success) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center"
      onMouseDown={onOverlayClick}
    >
      <div
        ref={modalRef}
        onMouseDown={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-xl rounded-2xl shadow-xl p-6"
      >
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-semibold">
            Jonli Yuborish — {dentist?.name}
          </h2>
          <button onClick={onClose} className="text-xl">
            ✕
          </button>
        </div>
        <input
          value={patientId}
          onChange={(e) => {
            clearSelection();
            setPatientId(e.target.value);
          }}
          onBlur={searchByPatientId}
          placeholder="Bemor ID (B-1)"
          className="w-full border p-2 rounded mb-3"
        />
        <input
          value={formatPhone(phoneDigits)}
          onChange={(e) => {
            clearSelection();
            setPhoneDigits(digitsOnly(e.target.value).slice(0, 12));
          }}
          onBlur={searchByPhone}
          placeholder="+998 (__) ___-__-__"
          className="w-full border p-2 rounded mb-3"
        />
        <div className="relative">
          <input
            value={name}
            onChange={(e) => {
              clearSelection();
              setName(e.target.value);
            }}
            placeholder="Ism sharif"
            className="w-full border p-2 rounded"
          />

          {suggestions.length > 0 && (
            <div className="absolute z-20 w-full bg-white border rounded shadow mt-1">
              {suggestions.map((p) => (
                <div
                  key={p._id}
                  onClick={() => fillPatient(p)}
                  className="p-2 cursor-pointer hover:bg-gray-100"
                >
                  {p.name} • {p.phone}
                </div>
              ))}
            </div>
          )}
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Izoh"
          className="w-full border p-2 rounded mt-3"
        />

        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="border px-4 py-2 rounded">
            Bekor qilish
          </button>
          <button
            onClick={submit}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            Davom etish
          </button>
        </div>
      </div>
    </div>
  );
};

export default WalkInModal;
