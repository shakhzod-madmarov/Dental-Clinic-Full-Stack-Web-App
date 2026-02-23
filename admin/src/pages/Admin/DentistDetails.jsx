import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";

const specialityOptions = [
  "Terapevtik stomatologiya (Tish terapevti)",
  "Ortodontiya",
  "Ortopedik stomatologiya",
  "Jarrohlik stomatologiya (Stomatolog-xirurgiya)",
  "Parodontologiya",
  "Bolalar stomatologiyasi (Pedodontiya)",
  "Implantologiya",
  "Estetik stomatologiya",
  "Rentgenologiya",
];

const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ\u0400-\u04FF\s'-]+$/u;
const phonePattern = /^\+998\s\(\d{2}\)\s\d{3}-\d{2}-\d{2}$/;
const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const formatPhone = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  let local = digits;

  if (digits.startsWith("998")) local = digits.slice(3);
  else if (digits.startsWith("0")) local = digits.replace(/^0+/, "");

  local = local.slice(0, 9);

  const a = local.slice(0, 2);
  const b = local.slice(2, 5);
  const c = local.slice(5, 7);
  const d = local.slice(7, 9);

  let formatted = "+998";
  if (a) formatted += " (" + a + (a.length === 2 ? ")" : "");
  if (b) formatted += " " + b;
  if (c) formatted += "-" + c;
  if (d) formatted += "-" + d;

  return formatted;
};

const DentistDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { backendUrl, aToken } = useContext(AdminContext);

  const authHeader = useMemo(() => ({ headers: { atoken: aToken } }), [aToken]);

  const fileRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await axios.get(
          `${backendUrl}/api/admin/dentists/${id}`,
          authHeader,
        );

        if (!data?.success) {
          toast.error(data?.message || "Xatolik");
          setForm(null);
          return;
        }

        const d = data.dentist;

        setForm({
          name: d?.name || "",
          phone: formatPhone(d?.phone || ""),
          email: d?.email || "",
          gender: d?.gender || "male",
          experience: String(d?.experience ?? ""),
          speciality: Array.isArray(d?.speciality) ? d.speciality : [],
          degree: d?.degree || "",
          about: d?.about || "",
          imageUrl: d?.image || "",
        });

        setErrors({});
        setImageFile(null);
        setImagePreview(d?.image || "");
      } catch {
        toast.error("Profilni yuklashda xatolik");
        setForm(null);
      } finally {
        setLoading(false);
      }
    };

    if (aToken && id) load();
  }, [aToken, id, backendUrl, authHeader]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setErrors((p) => ({ ...p, [name]: "" }));

    if (name === "name") {
      const clean = value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\u0400-\u04FF\s'-]/gu, "");
      setForm((p) => ({ ...p, name: clean }));
      return;
    }

    if (name === "phone") {
      setForm((p) => ({ ...p, phone: formatPhone(value) }));
      return;
    }

    if (name === "experience") {
      const digits = value.replace(/\D/g, "");
      setForm((p) => ({ ...p, experience: digits }));
      return;
    }

    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleMultiSelectChange = (e) => {
    const selected = Array.from(e.target.selectedOptions, (o) => o.value);
    setForm((p) => ({ ...p, speciality: selected }));
    setErrors((p) => ({ ...p, speciality: "" }));
  };

  const pickImage = () => fileRef.current?.click();

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type?.startsWith("image/")) {
      toast.error("Faqat rasm faylini yuklang (jpg/png/webp)");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error("Rasm hajmi 20MB dan kichik bo‘lsin");
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const validateAll = () => {
    const errs = {};

    if (!form.name.trim()) errs.name = "Ism majburiy.";
    else if (!nameRegex.test(form.name.trim()))
      errs.name = "Ism faqat harflardan iborat bo‘lishi kerak.";

    if (!form.phone.trim()) errs.phone = "Telefon majburiy.";
    else if (!phonePattern.test(form.phone))
      errs.phone = "Telefon formati: +998 (95) 123-45-67";

    if (!form.email.trim()) errs.email = "Email majburiy.";
    else if (!emailRegex.test(form.email))
      errs.email = "Email formati noto‘g‘ri.";

    if (!form.gender) errs.gender = "Jins tanlanishi kerak.";

    if (form.experience === "") errs.experience = "Tajriba (yil) majburiy.";
    else {
      const exp = Number(form.experience);
      if (!Number.isInteger(exp) || exp < 0 || exp > 50)
        errs.experience = "Tajriba 0..50 butun son bo‘lsin.";
    }

    if (!form.speciality || form.speciality.length === 0)
      errs.speciality = "Hech bo‘lmaganda bitta mutaxassislik tanlang.";

    if (!form.degree.trim()) errs.degree = "Daraja majburiy.";

    if (!form.about.trim()) errs.about = "Stomatolog haqida yozing.";
    else if (form.about.trim().length < 10)
      errs.about = "Kamida 10 ta belgidan iborat bo‘lsin.";

    return errs;
  };

  const onSave = async (e) => {
    e.preventDefault();

    const errs = validateAll();
    if (Object.keys(errs).length) {
      setErrors(errs);
      toast.error("Iltimos, formani to‘g‘ri to‘ldiring");
      return;
    }

    try {
      setSaving(true);

      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("phone", form.phone.trim());
      fd.append("email", form.email.trim());
      fd.append("gender", form.gender);
      fd.append("experience", String(Number(form.experience || 0)));
      fd.append("degree", form.degree.trim());
      fd.append("about", form.about.trim());
      fd.append("speciality", JSON.stringify(form.speciality)); 

      if (imageFile) fd.append("image", imageFile);

      const { data } = await axios.put(
        `${backendUrl}/api/admin/dentists/${id}`,
        fd,
        {
          headers: {
            atoken: aToken,
            "Content-Type": "multipart/form-data",
          },
        },
      );

      if (!data?.success) {
        toast.error(data?.message || "Saqlashda xatolik");
        return;
      }

      toast.success("Profil saqlandi");

      const d = data.dentist;
      setForm((p) => ({
        ...p,
        name: d?.name || "",
        phone: formatPhone(d?.phone || ""),
        email: d?.email || "",
        gender: d?.gender || "male",
        experience: String(d?.experience ?? ""),
        speciality: Array.isArray(d?.speciality) ? d.speciality : [],
        degree: d?.degree || "",
        about: d?.about || "",
        imageUrl: d?.image || p?.imageUrl || "",
      }));

      setImageFile(null);
      setImagePreview(d?.image || imagePreview);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Saqlashda xatolik");
    } finally {
      setSaving(false);
    }
  };

  const toImg = (path) => {
    if (!path) return "";
    if (path.startsWith("blob:")) return path;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${backendUrl}${path}`;
  };

  if (loading) return <div className="p-6 text-gray-500">Yuklanmoqda...</div>;
  if (!form) return <div className="p-6 text-gray-500">Topilmadi</div>;

  return (
    <main className="w-full min-h-screen bg-gray-50 px-4 py-8">
      <article className="mx-auto w-full max-w-6xl overflow-hidden rounded-2xl bg-white shadow">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <section className="bg-gray-50 p-6">
            <div className="relative overflow-hidden rounded-2xl border bg-white shadow-sm">
              <img
                src={toImg(imagePreview || form.imageUrl)}
                alt={form.name ? `${form.name} rasmi` : "Stomatolog rasmi"}
                className="h-[380px] w-full object-cover sm:h-[520px]"
                onError={(e) => {
                  e.currentTarget.src =
                    "https://via.placeholder.com/1200x800?text=Dentist";
                }}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                hidden
              />
              <button
                type="button"
                onClick={pickImage}
                className="rounded-lg border bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50"
              >
                Rasmni yangilash
              </button>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
              >
                ← Orqaga
              </button>
              <p className="text-xs text-gray-400">
                PNG/JPG/WebP (max 20MB) — rasm ixtiyoriy
              </p>
            </div>
          </section>
          <section className="p-8">
            <form onSubmit={onSave} noValidate>
              <fieldset className="space-y-5">
                <legend className="text-sm font-semibold text-gray-700">
                  Stomatolog profili (Admin tahriri)
                </legend>
                <Field label="Ism Sharif" error={errors.name}>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Masalan: Dr. Dilshoda Qodirova"
                    className={inputClass(errors.name)}
                  />
                </Field>
                <Field label="Jins" error={errors.gender}>
                  <div className="flex gap-3">
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 ${
                        form.gender === "male"
                          ? "border-primary bg-primary/10"
                          : "border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="gender"
                        value="male"
                        checked={form.gender === "male"}
                        onChange={handleChange}
                        className="accent-primary"
                      />
                      <span className="text-sm">Erkak</span>
                    </label>
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 ${
                        form.gender === "female"
                          ? "border-primary bg-primary/10"
                          : "border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="gender"
                        value="female"
                        checked={form.gender === "female"}
                        onChange={handleChange}
                        className="accent-primary"
                      />
                      <span className="text-sm">Ayol</span>
                    </label>
                  </div>
                </Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Telefon" error={errors.phone}>
                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+998 (__) ___-__-__"
                      inputMode="tel"
                      className={inputClass(errors.phone)}
                    />
                  </Field>
                  <Field label="Email" error={errors.email}>
                    <input
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      type="email"
                      placeholder="dr@gmail.com"
                      className={inputClass(errors.email)}
                    />
                  </Field>
                </div>
                <Field label="Tajriba (yil)" error={errors.experience}>
                  <input
                    name="experience"
                    value={form.experience}
                    onChange={handleChange}
                    type="number"
                    min="0"
                    max="50"
                    placeholder="Masalan: 5"
                    className={inputClass(errors.experience)}
                  />
                </Field>
                <Field label="Mutaxassislik(lar)" error={errors.speciality}>
                  <select
                    multiple
                    value={form.speciality}
                    onChange={handleMultiSelectChange}
                    className={`${inputClass(errors.speciality)} h-32`}
                  >
                    {specialityOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-gray-500">
                    Bir nechta tanlash uchun <b>Ctrl</b> (Mac: <b>Cmd</b>).
                  </p>
                </Field>
                <Field label="Ma’lumoti / Darajasi" error={errors.degree}>
                  <input
                    name="degree"
                    value={form.degree}
                    onChange={handleChange}
                    placeholder="Masalan: Tibbiyot doktori"
                    className={inputClass(errors.degree)}
                  />
                </Field>
                <Field label="Stomatolog haqida" error={errors.about}>
                  <textarea
                    name="about"
                    value={form.about}
                    onChange={handleChange}
                    rows="5"
                    placeholder="Mutaxassis haqida batafsil..."
                    className={`${inputClass(errors.about)} resize-none`}
                  />
                </Field>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className={`rounded-md px-6 py-2 font-semibold text-white shadow-md transition ${
                      saving
                        ? "cursor-not-allowed bg-gray-400"
                        : "bg-gradient-to-r from-primary to-secondary hover:opacity-95"
                    }`}
                  >
                    {saving ? "Saqlanmoqda..." : "Saqlash"}
                  </button>
                </div>
              </fieldset>
            </form>
          </section>
        </div>
      </article>
    </main>
  );
};

const Field = ({ label, error, children }) => (
  <div>
    <label className="mb-1 block text-sm font-medium text-gray-700">
      {label}
    </label>
    {children}
    {error ? <p className="mt-1 text-sm text-red-600">{error}</p> : null}
  </div>
);

const inputClass = (err) =>
  `w-full rounded-md border px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary ${
    err ? "border-red-400" : "border-gray-300"
  }`;

export default DentistDetails;
