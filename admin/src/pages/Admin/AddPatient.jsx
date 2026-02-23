import { useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";

const formatPhone = (raw = "") => {
  const digits = raw.replace(/\D/g, "");
  let local = digits;
  if (digits.startsWith("998")) local = digits.slice(3);
  if (local.length > 9) local = local.slice(0, 9);

  const a = local.slice(0, 2);
  const b = local.slice(2, 5);
  const c = local.slice(5, 7);
  const d = local.slice(7, 9);

  let out = "+998";
  if (a) out += ` (${a})`;
  if (b) out += ` ${b}`;
  if (c) out += `-${c}`;
  if (d) out += `-${d}`;
  return out;
};

const AddPatient = () => {
  const { backendUrl, aToken } = useContext(AdminContext);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    DOB: "",
    gender: "Tanlanmagan",
    address: { line1: "", line2: "" },
  });

  const [created, setCreated] = useState(null);

  const onChange = (e) => {
    const { name, value } = e.target;

    if (name.startsWith("address.")) {
      const key = name.split(".")[1];
      setForm((p) => ({
        ...p,
        address: { ...p.address, [key]: value },
      }));
      return;
    }

    if (name === "phone") {
      setForm((p) => ({ ...p, phone: formatPhone(value) }));
      return;
    }

    setForm((p) => ({ ...p, [name]: value }));
  }; 

  const submit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.phone || !form.DOB) {
      toast.error("Ism, telefon va tug‘ilgan sana majburiy");
      return;
    }
    try {
      const body = {
        ...form,
        address: form.address,
      };

      const { data } = await axios.post(
        `${backendUrl}/api/admin/patients/create`,
        body,
        {
          headers: { atoken: aToken },
        },
      );

      if (!data.success) {
        toast.error(data.message || "Xatolik");
        return;
      }

      toast.success("Bemor yaratildi");
      setCreated(data.patient);

      setForm({
        name: "",
        phone: "",
        email: "",
        DOB: "",
        gender: "Tanlanmagan",
        address: { line1: "", line2: "" },
      });
    } catch (e) {
      toast.error(e?.response?.data?.message || "Server xatosi");
    }

  };

  return (
    <main className="w-full p-6 bg-gray-50 min-h-screen">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-primary mb-6">
          + Yangi bemor yaratish
        </h1>

        {created && (
          <div className="mb-6 p-4 bg-green-50 border rounded-xl">
            <p className="font-semibold text-green-800">✅ Bemor yaratildi</p>
            <p>
              <b>ID:</b> {created.patientId}
            </p>
            <p>
              {created.name} · {created.phone}
            </p>
            <p className="text-sm text-gray-600 mt-2">
              Bemor login sahifasida <b>Bemor ID</b> va <b>DOB</b> orqali parol
              o‘rnatadi
            </p>
          </div>
        )}
        <form
          onSubmit={submit}
          className="bg-white p-6 rounded-2xl shadow space-y-4"
        >
          <input
            name="name"
            value={form.name}
            onChange={onChange}
            placeholder="Ism sharif"
            className="w-full border px-4 py-2 rounded-lg"
          />
          <input
            name="phone"
            value={form.phone}
            onChange={onChange}
            placeholder="+998 (__) ___-__-__"
            className="w-full border px-4 py-2 rounded-lg"
          />
          <input
            name="email"
            value={form.email}
            onChange={onChange}
            placeholder="Email (ixtiyoriy)"
            className="w-full border px-4 py-2 rounded-lg"
          />
          <input
            type="date"
            name="DOB"
            value={form.DOB}
            onChange={onChange}
            className="w-full border px-4 py-2 rounded-lg"
          />
          <select
            name="gender"
            value={form.gender}
            onChange={onChange}
            className="w-full border px-4 py-2 rounded-lg"
          >
            <option value="Tanlanmagan">Tanlanmagan</option>
            <option value="Erkak">Erkak</option>
            <option value="Ayol">Ayol</option>
          </select>
          <input
            name="address.line1"
            value={form.address.line1}
            onChange={onChange}
            placeholder="Shahar / Tuman"
            className="w-full border px-4 py-2 rounded-lg"
          />
          <input
            name="address.line2"
            value={form.address.line2}
            onChange={onChange}
            placeholder="Mahalla / Ko‘cha"
            className="w-full border px-4 py-2 rounded-lg"
          />
          <button className="w-full bg-primary text-white py-3 rounded-xl font-semibold">
            Bemor yaratish
          </button>
        </form>
      </div>
    </main>
  );
};

export default AddPatient;
