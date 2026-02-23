import { useState } from "react";
import emailjs from "emailjs-com";

const EMAILJS_SERVICE = "service_b89y2ir";
const EMAILJS_TEMPLATE = "template_ba4wnh4";
const EMAILJS_USER = "HEGuGH7nflbWTN6US";

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  const formatUzPhone = (raw) => {
    const digits = raw.replace(/\D/g, "");

    let local = digits;
    if (digits.startsWith("998")) {
      local = digits.slice(3);
    } else if (digits.startsWith("0")) {
      local = digits.replace(/^0+/, "");
    }

    local = local.slice(0, 9);

    const a = local.slice(0, 2);
    const b = local.slice(2, 5);
    const c = local.slice(5, 7);
    const d = local.slice(7, 9);

    let formatted = "+998";
    if (a.length > 0) {
      formatted += " (" + a;
      if (a.length === 2) formatted += ")";
    }
    if (b.length > 0) {
      formatted += (a.length === 2 ? " " : " ") + b;
    }
    if (c.length > 0) formatted += "-" + c;
    if (d.length > 0) formatted += "-" + d;

    return formatted;
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Ism majburiy.";
    if (!formData.phone.trim()) newErrors.phone = "Telefon raqam majburiy.";
    else {
      const re = /^\+998\s\(\d{2}\)\s\d{3}-\d{2}-\d{2}$/;
      if (!re.test(formData.phone))
        newErrors.phone =
          "Telefon formati noto‘g‘ri. Masalan: +998 (95) 123-45-67";
    }
    if (formData.email && !/^\S+@\S+\.\S+$/.test(formData.email))
      newErrors.email = "Elektron pochta noto‘g‘ri.";
    if (!formData.message.trim()) newErrors.message = "Xabar majburiy.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone") {
      const formatted = formatUzPhone(value);
      setFormData((p) => ({ ...p, phone: formatted }));
      setErrors((p) => ({ ...p, phone: "" }));
    } else {
      setFormData((p) => ({ ...p, [name]: value }));
      setErrors((p) => ({ ...p, [name]: "" }));
    }
    setStatus({ type: "", message: "" });
  };

  const handlePhonePaste = (e) => {
    e.preventDefault();
    const paste = (e.clipboardData || window.clipboardData).getData("text");
    const formatted = formatUzPhone(paste);
    setFormData((p) => ({ ...p, phone: formatted }));
    setErrors((p) => ({ ...p, phone: "" }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setStatus({ type: "", message: "" });

    const templateParams = {
      user_name: formData.name,
      user_phone: formData.phone,
      user_email: formData.email || "—",
      message: formData.message,
    };

    emailjs
      .send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, templateParams, EMAILJS_USER)
      .then(
        () => {
          setStatus({
            type: "success",
            message: "Xabaringiz yuborildi — tez orada bog‘lanamiz.",
          });
          setFormData({ name: "", phone: "", email: "", message: "" });
          setErrors({});
        },
        (err) => {
          console.error("EmailJS error:", err);
          setStatus({
            type: "error",
            message: "Xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.",
          });
        }
      )
      .finally(() => setLoading(false));
  };

  return (
    <>
      <header className="py-12 text-center">
        <div className="max-w-5xl mx-auto px-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 text-primary">
            Biz bilan bog‘laning
          </h1>
          <p className="text-gray-600 max-w-3xl mx-auto">
            Savollaringiz bormi yoki uchrashuv belgilamoqchimisiz? Quyidagi
            shakl orqali bizga yozing — jamoamiz tez orada sizga javob beradi.
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <section className="bg-white rounded-2xl shadow p-6 border border-gray-100">
          <h2 className="text-2xl font-semibold text-primary mb-4">
            Aloqa ma’lumotlari
          </h2>
          <address className="not-italic text-gray-700 space-y-3 mb-6">
            <div>
              <strong className="mr-2">Telefon:</strong>
              <a
                href="tel:+998952037070"
                className="hover:text-primary font-medium"
              >
                +998 (95) 203-70-70
              </a>
            </div>
            <div>
              <strong className="mr-2">Telefon:</strong>
              <a
                href="tel:+998552037070"
                className="hover:text-primary font-medium"
              >
                +998 (55) 203-70-70
              </a>
            </div>
            <div>
              <strong className="mr-2">Email:</strong>
              <a
                href="mailto:info@orzustoma.uz"
                className="hover:text-primary font-medium"
              >
                info@orzustoma.uz
              </a>
            </div>
            <div>
              <strong className="mr-2">Ish vaqti:</strong>
              <span className="font-medium">24 / 7 xizmat</span>
            </div>
          </address>
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">Ijtimoiy tarmoqlar</h3>
            <div className="flex flex-wrap gap-3">
              <a
                href="https://t.me/+998952037070"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center p-3 rounded-full bg-gray-100 hover:bg-gray-200 transition"
                aria-label="Telegram"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M21 4L3 11.5l4 1.5 1.5 4L21 4z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <a
                href="https://wa.me/+998952037070"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center p-3 rounded-full bg-gray-100 hover:bg-gray-200 transition"
                aria-label="WhatsApp"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M21 12A9 9 0 1 0 11.1 21L8 22l1.1-3.2A9 9 0 0 0 21 12z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M17 14c-.3-.1-1.8-.9-2-.9s-.4 0-.6.1c-.6.3-1.2.5-1.9.1-.6-.3-1.1-.9-1.4-1.5-.2-.5-.1-.8.2-1.1l.4-.4c.3-.3.4-.6.2-.9-.2-.3-.6-.6-1-.9-.4-.3-1-.6-1.5-.6-.5 0-.9.1-1.3.2"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/orzu_stoma_denta/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center p-3 rounded-full bg-gray-100 hover:bg-gray-200 transition"
                aria-label="Instagram"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
                  <rect
                    x="3"
                    y="3"
                    width="18"
                    height="18"
                    rx="5"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="3"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  />
                  <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
                </svg>
              </a>
              <a
                href="https://facebook.com/yourpage"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center p-3 rounded-full bg-gray-100 hover:bg-gray-200 transition"
                aria-label="Facebook"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M18 2h-3a3 3 0 0 0-3 3v3H9v3h3v7h3v-7h2.2l.8-3H15V5a1 1 0 0 1 1-1h2V2z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <a
                href="https://linkedin.com/company/yourcompany"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center p-3 rounded-full bg-gray-100 hover:bg-gray-200 transition"
                aria-label="LinkedIn"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
                  <rect
                    x="2"
                    y="3"
                    width="20"
                    height="18"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M6 9v8"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                  <circle cx="6" cy="6" r="1" fill="currentColor" />
                  <path
                    d="M10 13v4"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M10 10.5c0-.8 0-2 2-2s2 1.2 2 2V17"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              </a>
            </div>
          </div>
          <div className="mt-6 rounded-lg overflow-hidden border border-gray-100 shadow-sm">
            <iframe
              title="Orzu Stoma manzili"
              src="https://yandex.ru/map-widget/v1/-/CLH6F2Pk"
              width="100%"
              height="220"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
            />
          </div>
        </section>
        <section className="bg-white rounded-2xl shadow p-6 border border-gray-100">
          <h2 className="text-2xl font-semibold text-primary mb-4">
            Xabar yuborish
          </h2>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Ism <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                className={`w-full rounded-md px-4 py-3 border ${
                  errors.name ? "border-red-500" : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-primary`}
                placeholder="Ism sharifingizni kiriting"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? "name-error" : undefined}
              />
              {errors.name && (
                <p id="name-error" className="text-sm text-red-600 mt-1">
                  {errors.name}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Telefon raqam <span className="text-red-500">*</span>
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                value={formData.phone}
                onChange={handleChange}
                onPaste={handlePhonePaste}
                placeholder="+998 (__) ___-__-__"
                className={`w-full rounded-md px-4 py-3 border ${
                  errors.phone ? "border-red-500" : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-primary`}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
              {errors.phone && (
                <p id="phone-error" className="text-sm text-red-600 mt-1">
                  {errors.phone}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Elektron pochta
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="___@gmail.com | ___@icloud.com | ___@mail.ru"
                className={`w-full rounded-md px-4 py-3 border ${
                  errors.email ? "border-red-500" : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-primary`}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
              {errors.email && (
                <p id="email-error" className="text-sm text-red-600 mt-1">
                  {errors.email}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="message"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Xabar <span className="text-red-500">*</span>
              </label>
              <textarea
                id="message"
                name="message"
                rows="5"
                value={formData.message}
                onChange={handleChange}
                placeholder="Xabaringizni yozing..."
                className={`w-full rounded-md px-4 py-3 border ${
                  errors.message ? "border-red-500" : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-primary resize-none`}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? "message-error" : undefined}
              />
              {errors.message && (
                <p id="message-error" className="text-sm text-red-600 mt-1">
                  {errors.message}
                </p>
              )}
            </div>
            {status.message && (
              <p
                className={`text-sm font-medium ${
                  status.type === "success" ? "text-green-600" : "text-red-600"
                }`}
              >
                {status.message}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-md font-semibold text-white ${
                loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-primary to-secondary hover:opacity-95"
              }`}
            >
              {loading ? "Yuborilmoqda..." : "Yuborish"}
            </button>
          </form>
        </section>
      </main>
    </>
  );
};

export default Contact;
