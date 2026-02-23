import { useContext, useState } from "react";
import eyesClosed from "../assets/login/eyes-closed.png";
import eyesOpened from "../assets/login/eyes-opened.png";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const { backendUrl, setToken } = useContext(AppContext);
  const navigate = useNavigate();

  const [mode, setMode] = useState("signup");

  const [formData, setFormData] = useState({
    image: null,
    name: "",
    emailOrPhone: "",
    email: "",
    phone: "",
    address: { line1: "", line2: "" },
    gender: "Tanlanmagan",
    DOB: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const formatPhone = (raw) => {
    const digits = (raw || "").replace(/\D/g, "");
    let local = digits;
    if (digits.startsWith("998")) local = digits.slice(3);
    else if (digits.startsWith("0")) local = digits.slice(1);
    local = local.slice(0, 9);
    const a = local.slice(0, 2);
    const b = local.slice(2, 5);
    const c = local.slice(5, 7);
    const d = local.slice(7, 9);
    let formatted = "+998";
    if (a) formatted += ` (${a})`;
    if (b) formatted += ` ${b}`;
    if (c) formatted += `-${c}`;
    if (d) formatted += `-${d}`;
    return formatted;
  };

  const isEmail = (value) =>
    /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);

  const isPhone = (value) =>
    /^\+998\s\(\d{2}\)\s\d{3}-\d{2}-\d{2}$/.test(value);

  const isNameValid = (value) => /^[A-Za-zА-Яа-яЁё\s]+$/.test(value);

  const getFieldError = (name, value) => {
    switch (name) {
      case "name":
        if (!value.trim()) return "Ism Sharifingiz majburiy.";
        if (!isNameValid(value))
          return "Ism Sharif faqat harflardan iborat bo‘lishi kerak.";
        return "";

      case "email":
        if (!value) return "";
        if (!isEmail(value)) return "Email formati noto‘g‘ri.";
        return "";

      case "phone":
        if (!value.trim()) return "Telefon raqamingiz majburiy.";
        if (!isPhone(value))
          return "Telefon formati noto‘g‘ri. Masalan: +998 (95) 123-45-67";
        return "";

      case "emailOrPhone":
        if (!value.trim()) return "Email yoki telefoningiz majburiy.";
        if (!isEmail(value) && !isPhone(value))
          return "Email yoki telefon formati noto‘g‘ri.";
        return "";

      case "password":
        if (!value.trim()) return "Parol majburiy.";
        if (value.length < 6)
          return "Parol kamida 6 ta belgidan iborat bo‘lishi kerak.";
        return "";

      case "address.line1":
        if (!value.trim()) return "Shaxar / Tuman majburiy.";
        if (!/^[A-Za-zА-Яа-яЁё\s]+$/.test(value))
          return "Shaxar / Tuman faqat harflardan iborat bo‘lishi kerak.";
        return "";

      case "address.line2":
        if (!value.trim()) return "Mahalla, Ko'cha, Xonadaon majburiy.";
        return "";

      case "DOB":
        if (!value) return "Tug‘ilgan sana majburiy.";
        return "";

      case "patientId":
        if (!value.trim()) return "Bemor ID majburiy (masalan: B-12).";
        if (!/^B-\d+$/i.test(value.trim()))
          return "Bemor ID formati noto‘g‘ri. Masalan: B-12";
        return "";

      default:
        return "";
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({ ...prev, image: file }));
      setErrors((prev) => ({ ...prev, image: "" }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name.startsWith("address.")) {
      const key = name.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        address: { ...prev.address, [key]: value },
      }));
      setErrors((prev) => ({ ...prev, [name]: getFieldError(name, value) }));
      return;
    }

    let newValue = value;

    if (name === "phone" || name === "emailOrPhone") {
      if (/^\+?998|\d+$/.test(value)) newValue = formatPhone(value);
    }

    setFormData((prev) => ({ ...prev, [name]: newValue }));
    setErrors((prev) => ({ ...prev, [name]: getFieldError(name, newValue) }));
  };

  const handlePhonePaste = (e) => {
    e.preventDefault();
    const paste = (e.clipboardData || window.clipboardData).getData("text");
    const formatted = formatPhone(paste);

    setFormData((prev) => ({
      ...prev,
      phone: formatted,
      emailOrPhone: mode === "login" ? formatted : prev.emailOrPhone,
    }));
    setErrors((prev) => ({ ...prev, phone: "", emailOrPhone: "" }));
  };

  const validateAll = () => {
    const nextErrors = {};

    if (mode === "signup") {
      nextErrors.name = getFieldError("name", formData.name);
      nextErrors.email = getFieldError("email", formData.email);
      nextErrors.phone = getFieldError("phone", formData.phone);
      nextErrors["address.line1"] = getFieldError(
        "address.line1",
        formData.address.line1,
      );
      nextErrors["address.line2"] = getFieldError(
        "address.line2",
        formData.address.line2,
      );
      nextErrors.DOB = getFieldError("DOB", formData.DOB);
      nextErrors.password = getFieldError("password", formData.password);

      if (formData.gender === "Tanlanmagan") {
        nextErrors.gender = "Iltimos jinsni tanlang (Erkak yoki Ayol)";
      }
    }

    if (mode === "login") {
      nextErrors.emailOrPhone = getFieldError(
        "emailOrPhone",
        formData.emailOrPhone,
      );
      nextErrors.password = getFieldError("password", formData.password);
    }

    if (mode === "activate") {
      nextErrors.name = getFieldError("name", formData.name);
      nextErrors.phone = getFieldError("phone", formData.phone);
      nextErrors.DOB = getFieldError("DOB", formData.DOB);
      nextErrors.password = getFieldError("password", formData.password);
    }

    Object.keys(nextErrors).forEach((k) => {
      if (!nextErrors[k]) delete nextErrors[k];
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const resetForm = () => {
    setFormData({
      image: null,
      name: "",
      emailOrPhone: "",
      email: "",
      phone: "",
      address: { line1: "", line2: "" },
      gender: "Tanlanmagan",
      DOB: "",
      password: "",
      patientId: "",
    });
    setErrors({});
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) return;

    try {
      if (mode === "signup") {
        const body = new FormData();
        body.append("name", formData.name);
        body.append("email", formData.email);
        body.append("phone", formData.phone);
        body.append("password", formData.password);
        body.append("DOB", formData.DOB);
        body.append("gender", formData.gender);
        body.append("address", JSON.stringify(formData.address));
        if (formData.image) body.append("image", formData.image);

        const { data } = await axios.post(
          `${backendUrl}/api/user/register`,
          body,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        );

        if (data.success) {
          localStorage.setItem("token", data.token);
          setToken(data.token);
          toast.success(data.message || "Ro'yxatdan o'tish muvaffaqiyatli");
          navigate("/");
        } else {
          toast.error(data.message || "Ro'yxatdan o'tishda xatolik");
        }
        return;
      }

      if (mode === "login") {
        const payload = {
          emailOrPhone: formData.emailOrPhone,
          password: formData.password,
        };

        const { data } = await axios.post(
          `${backendUrl}/api/user/login`,
          payload,
        );

        if (data.success) {
          localStorage.setItem("token", data.token);
          setToken(data.token);
          toast.success("Kirish muvaffaqiyatli");
          navigate("/");
        } else {
          if (data.code === "NEEDS_ACTIVATION") {
            toast.info(data.message);
            setMode("activate");
            setFormData((p) => ({
              ...p,
              name: "",
              phone: isPhone(p.emailOrPhone) ? p.emailOrPhone : "",
              password: "",
              DOB: "",
            }));
            return;
          }
          toast.error(data.message);
        }
      }

      if (mode === "activate") {
        const payload = {
          name: formData.name.trim(),
          phone: formData.phone.replace(/\D/g, ""),
          DOB: formData.DOB,
          password: formData.password,
        };

        const { data } = await axios.post(
          `${backendUrl}/api/user/claim/by-id-dob`,
          payload,
        );

        if (data.success) {
          toast.success("Akkaunt faollashtirildi. Endi login qiling.");
          setMode("login");
          resetForm();
        } else {
          toast.error(data.message);
        }
      }
    } catch (error) {
      console.error("onSubmit error:", error);
      toast.error(
        error?.response?.data?.message || error?.message || "Server error",
      );
    }
  };

  const title =
    mode === "signup"
      ? "Hisob (Profil) yaratish"
      : mode === "login"
        ? "Tizimga (Profilga) kirish"
        : "Akkauntni faollashtirish";

  return (
    <div className="min-h-[90vh] w-screen left-1/2 -translate-x-1/2 relative flex items-center justify-center bg-gradient-to-br from-grayLight to-white px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
        <header className="text-center mb-6">
          <h1 className="text-2xl font-bold text-primary mb-2">{title}</h1>
          <p className="text-gray-600 text-sm">
            {mode === "activate"
              ? "Admin yaratgan akkauntni Bemor ID va tug‘ilgan sana orqali faollashtiring."
              : "Uchrashuvni band qilish uchun iltimos, hisobingizdan foydalaning."}
          </p>
        </header>

        <form onSubmit={onSubmit} noValidate className="space-y-5">
          {mode === "signup" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Profil rasmi (ixtiyoriy)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full border rounded-md px-4 py-3 text-sm outline-none border-gray-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ism sharifingiz
                </label>
                <input
                  name="name"
                  type="text"
                  placeholder="Ism Sharifingiz"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                    errors.name ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.name && (
                  <p className="text-red-600 text-sm mt-1">{errors.name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email manzilingiz (ixtiyoriy)
                </label>
                <input
                  name="email"
                  type="email"
                  placeholder="___@gmail.com | ___@icloud.com | ___@mail.ru"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                    errors.email ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.email && (
                  <p className="text-red-600 text-sm mt-1">{errors.email}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefon raqam
                </label>
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="+998 (__) ___-__-__"
                  value={formData.phone}
                  onChange={handleChange}
                  onPaste={handlePhonePaste}
                  className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                    errors.phone ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.phone && (
                  <p className="text-red-600 text-sm mt-1">{errors.phone}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Shaxar / Tuman
                </label>
                <input
                  name="address.line1"
                  type="text"
                  placeholder="Shaxar / Tuman"
                  value={formData.address.line1}
                  onChange={handleChange}
                  className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                    errors["address.line1"]
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                />
                {errors["address.line1"] && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors["address.line1"]}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mahalla, Ko'cha, Xonadon
                </label>
                <input
                  name="address.line2"
                  type="text"
                  placeholder="Mahalla, Ko'cha, Xonadon"
                  value={formData.address.line2}
                  onChange={handleChange}
                  className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                    errors["address.line2"]
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                />
                {errors["address.line2"] && (
                  <p className="text-red-600 text-sm mt-1">
                    {errors["address.line2"]}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jins
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none border-gray-300"
                >
                  <option value="Tanlanmagan">Tanlanmagan</option>
                  <option value="Erkak">Erkak</option>
                  <option value="Ayol">Ayol</option>
                </select>
                {errors.gender && (
                  <p className="text-red-600 text-sm mt-1">{errors.gender}</p>
                )}
              </div>
            </>
          )}
          {mode === "login" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email yoki telefon raqam
              </label>
              <input
                name="emailOrPhone"
                type="text"
                placeholder="Elektron pochta yoki +998 (__) ___-__-__"
                value={formData.emailOrPhone}
                onChange={handleChange}
                onPaste={handlePhonePaste}
                className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                  errors.emailOrPhone ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.emailOrPhone && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.emailOrPhone}
                </p>
              )}
            </div>
          )}
          {mode === "activate" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ism sharifingiz
                </label>
                <input
                  name="name"
                  type="text"
                  placeholder="Ism Sharifingiz"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                    errors.name ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.name && (
                  <p className="text-red-600 text-sm mt-1">{errors.name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefon raqam
                </label>
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="+998 (__) ___-__-__"
                  value={formData.phone}
                  onChange={handleChange}
                  onPaste={handlePhonePaste}
                  className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                    errors.phone ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.phone && (
                  <p className="text-red-600 text-sm mt-1">{errors.phone}</p>
                )}
              </div>
            </>
          )}
          {(mode === "signup" || mode === "activate") && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tug‘ilgan sana
              </label>
              <input
                name="DOB"
                type="date"
                value={formData.DOB}
                onChange={handleChange}
                max={new Date().toISOString().split("T")[0]}
                className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                  errors.DOB ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.DOB && (
                <p className="text-red-600 text-sm mt-1">{errors.DOB}</p>
              )}
            </div>
          )}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {mode === "activate" ? "Yangi parol" : "Parolingiz"}
            </label>
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder={mode === "activate" ? "Yangi parol" : "Parolingiz"}
              value={formData.password}
              onChange={handleChange}
              className={`w-full border rounded-md px-4 py-3 focus:ring-2 focus:ring-primary text-sm outline-none ${
                errors.password ? "border-red-500" : "border-gray-300"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-[34px] hover:scale-110 transition-transform"
            >
              <img
                src={showPassword ? eyesOpened : eyesClosed}
                alt=""
                className="w-6 h-6 object-contain"
              />
            </button>
            {errors.password && (
              <p className="text-red-600 text-sm mt-1">{errors.password}</p>
            )}
          </div>
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-primary to-secondary text-white font-semibold py-3 rounded-md shadow hover:opacity-95 transition"
          >
            {mode === "signup"
              ? "Hisob (Profil) yaratish"
              : mode === "login"
                ? "Tizimga (Profilga) kirish"
                : "Faollashtirish"}
          </button>
        </form>
        <div className="text-center text-sm text-gray-600 mt-6 space-y-2">
          {mode !== "login" && (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                resetForm();
              }}
              className="text-primary font-semibold hover:underline"
            >
              Login
            </button>
          )}
          {mode !== "signup" && (
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                resetForm();
              }}
              className="text-primary font-semibold hover:underline block mx-auto"
            >
              Ro‘yxatdan o‘tish
            </button>
          )}
          {mode !== "activate" && (
            <button
              type="button"
              onClick={() => {
                setMode("activate");
                resetForm();
              }}
              className="text-primary font-semibold hover:underline block mx-auto"
            >
              "Admin yaratgan akkauntni Ism, tug‘ilgan sana va telefon raqam
              orqali faollashtiring."
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
