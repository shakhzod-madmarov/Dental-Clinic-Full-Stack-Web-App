import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import profilePic from "../assets/profile_pic.png";

const MyProfile = () => {
  const { userData, setUserData, token, backendUrl, getUserProfile } =
    useContext(AppContext);

  const [isEditing, setIsEditing] = useState(false);
  const [image, setImage] = useState(false);
  const [errors, setErrors] = useState({});

  const updateUserProfile = async () => {
    try {
      if (!token) {
        toast.error("Token topilmadi. Iltimos login qiling.");
        return;
      }

      const formData = new FormData();
      formData.append("name", userData.name || "");
      formData.append("email", userData.email || "");
      formData.append("phone", userData.phone || "");
      formData.append("gender", userData.gender || "Tanlanmagan");
      formData.append("DOB", userData.DOB || "");
      formData.append(
        "address",
        JSON.stringify({
          line1: userData?.address?.line1 || "",
          line2: userData?.address?.line2 || "",
        }),
      );

      if (image) {
        formData.append("image", image);
      }

      const { data } = await axios.post(
        backendUrl + "/api/user/profile",
        formData,
        {
          headers: {
            token,
            "Content-Type": "multipart/form-data",
          },
        },
      );

      if (data.success) {
        toast.success(data.message || "Akkaunt yangilandi");
        await getUserProfile();
        setIsEditing(false);
        setImage(false);
      } else {
        toast.error(data.message || "Akkauntni yangilashda xatolik");
      }
    } catch (error) {
      console.error("updateUserProfile error:", error);
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Server error (update)",
      );
    }
  };

  useEffect(() => {
    return () => {
      if (userData?.image?.startsWith("blob:")) {
        URL.revokeObjectURL(userData.image);
      }
    };
  }, [userData?.image]);

  const formatPhone = (raw) => {
    const digits = (raw || "").replace(/\D/g, "");
    let local = digits.startsWith("998")
      ? digits.slice(3)
      : digits.startsWith("0")
        ? digits.slice(1)
        : digits;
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

  const formatDisplayDate = (isoDate) => {
    if (!isoDate || isoDate === "Tanlanmagan") return "";
    const [year, month, day] = isoDate.split("-");
    if (!year || !month || !day) return isoDate;
    return `${day}-${month}-${year}`;
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const imgURL = URL.createObjectURL(file);
      setUserData((prev) => ({ ...prev, image: imgURL }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone") {
      setUserData((prev) => ({ ...prev, phone: formatPhone(value) }));
      setErrors((prev) => ({ ...prev, phone: "" }));
    } else if (name.includes("address.")) {
      const key = name.split(".")[1];
      setUserData((prev) => ({
        ...prev,
        address: { ...prev.address, [key]: value },
      }));
      setErrors((prev) => ({ ...prev, [key]: "" }));
    } else {
      setUserData((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const isEmail = (email) =>
    /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email);

  const validate = () => {
    const validationErrors = {};

    if (!userData.name?.trim()) validationErrors.name = "Ism majburiy.";
    else if (!/^[A-Za-zА-Яа-яЁё\s]+$/.test(userData.name))
      validationErrors.name =
        "Ism Sharif faqat harflardan iborat bo‘lishi kerak.";

    if (!userData.phone?.trim())
      validationErrors.phone = "Telefon raqam majburiy.";
    else if (!/^\+998\s\(\d{2}\)\s\d{3}-\d{2}-\d{2}$/.test(userData.phone))
      validationErrors.phone =
        "Telefon formati noto‘g‘ri. Masalan: +998 (95) 123-45-67";

    if (userData.email?.trim() && !isEmail(userData.email))
      validationErrors.email = "Email manzilingiz noto‘g‘ri.";

    if (!userData?.address?.line1?.trim())
      validationErrors.line1 = "Shaxar / Tuman majburiy.";
    else if (!/^[A-Za-zА-Яа-яЁё\s]+$/.test(userData.address.line1))
      validationErrors.line1 =
        "Shaxar / Tuman faqat harflardan iborat bo‘lishi kerak.";

    if (!userData?.address?.line2?.trim())
      validationErrors.line2 = "Mahalla, Ko'cha, Xonadaon majburiy.";

    if (userData.gender !== "Erkak" && userData.gender !== "Ayol") {
      validationErrors.gender = "Iltimos, jinsni tanlang (Erkak yoki Ayol)";
    }

    if (!userData.DOB || userData.DOB === "Tanlanmagan")
      validationErrors.DOB = "Tug‘ilgan sana majburiy.";
    else {
      const birthDate = new Date(userData.DOB);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      if (age < 1 || age > 100)
        validationErrors.DOB =
          "Yosh 1 dan kam yoki 100 dan ko‘p bo‘lmasligi kerak.";
    }

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    await updateUserProfile(); 
  };

  return (
    userData && (
      <>
        <header className="bg-gradient-to-r w-screen left-1/2 -translate-x-1/2 relative from-primary to-secondary text-white text-center py-10 shadow-sm">
          <h1 className="text-3xl font-bold">Mening Profilim</h1>
          <p className="text-sm opacity-90 mt-1">
            Shaxsiy ma’lumotlaringizni ko‘rish va tahrirlash
          </p>
        </header>
        <main className="min-h-[85vh] w-screen left-1/2 -translate-x-1/2 relative flex items-center justify-center bg-gradient-to-br from-gray-50 to-white px-6 py-12">
          <div className="w-full max-w-3xl bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <section className="flex flex-col sm:flex-row items-center gap-6 p-8 border-b border-gray-100">
              <figure className="relative group">
                <img
                  src={
                    userData?.image
                      ? String(userData.image).startsWith("blob:")
                        ? userData.image
                        : backendUrl + userData.image
                      : profilePic
                  }
                  alt={`${userData?.name || "User"} Akkauntni rasmi`}
                  className="w-28 h-28 rounded-full object-cover border-4 border-primary/30 shadow-md"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = profilePic;
                  }}
                />
                {isEditing && (
                  <>
                    <label
                      htmlFor="profileImage"
                      className="absolute inset-0 flex items-center justify-center bg-black/ text-white text-sm rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition"
                    >
                      O‘zgartirish
                    </label>
                    <input
                      id="profileImage"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </>
                )}
              </figure>
              <div className="text-center sm:text-left flex-1 text-grayDark">
                {isEditing ? (
                  <input
                    type="text"
                    name="name"
                    value={userData.name}
                    onChange={handleChange}
                    placeholder="Ism Sharifingiz"
                    onKeyDown={(e) =>
                      !/^[A-Za-zА-Яа-яЁё\s]*$/.test(e.key) && e.preventDefault()
                    }
                    className={`border rounded-md px-3 py-2 w-full focus:ring-2 focus:ring-primary ${
                      errors.name ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                ) : (
                  <h2 className="text-xl font-semibold text-grayDark">
                    {userData.name}
                  </h2>
                )}
                {errors.name && (
                  <p className="text-red-600 text-sm mt-1">{errors.name}</p>
                )}
                <p>{userData.email}</p>
                <p>{userData.phone}</p>
              </div>
            </section>
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-8">
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  Email
                </label>
                {isEditing ? (
                  <input
                    type="email"
                    name="email"
                    value={userData.email}
                    onChange={handleChange}
                    onKeyDown={(e) =>
                      !/^[A-Za-z0-9@._-]*$/.test(e.key) && e.preventDefault()
                    }
                    placeholder="Electron pochtangiz"
                    className={`w-full border rounded-md p-3 focus:ring-2 focus:ring-primary ${
                      errors.email ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                ) : (
                  <p className="text-gray-800 border p-3 rounded-md">
                    {userData.email}
                  </p>
                )}
                {errors.email && (
                  <p className="text-red-600 text-sm mt-1">{errors.email}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  Telefon
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    name="phone"
                    value={userData.phone}
                    onChange={handleChange}
                    placeholder="+998 (__) ___-__-__"
                    className={`w-full border rounded-md p-3 focus:ring-2 focus:ring-primary ${
                      errors.phone ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                ) : (
                  <p className="text-gray-800 border p-3 rounded-md">
                    {userData.phone}
                  </p>
                )}
                {errors.phone && (
                  <p className="text-red-600 text-sm mt-1">{errors.phone}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  Shaxar / Tuman
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="address.line1"
                    value={userData.address.line1}
                    onChange={handleChange}
                    placeholder="Shaxar / Tuman ingizni yozing"
                    onKeyDown={(e) =>
                      !/^[A-Za-zА-Яа-яЁё\s]*$/.test(e.key) && e.preventDefault()
                    }
                    className={`w-full border rounded-md p-3 focus:ring-2 focus:ring-primary ${
                      errors.line1 ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                ) : (
                  <p className="text-gray-800 border p-3 rounded-md">
                    {userData.address.line1}
                  </p>
                )}
                {errors.line1 && (
                  <p className="text-red-600 text-sm mt-1">{errors.line1}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  Mahalla, Ko'cha, Xonadon
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="address.line2"
                    value={userData.address.line2}
                    onChange={handleChange}
                    placeholder="Mahalla, Ko'cha, Xonadon ingizni yozing"
                    className={`w-full border rounded-md p-3 focus:ring-2 focus:ring-primary ${
                      errors.line2 ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                ) : (
                  <p className="text-gray-800 border p-3 rounded-md">
                    {userData.address.line2}
                  </p>
                )}
                {errors.line2 && (
                  <p className="text-red-600 text-sm mt-1">{errors.line2}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  Jins
                </label>
                {isEditing ? (
                  <select
                    name="gender"
                    value={userData.gender}
                    onChange={handleChange}
                    className="w-full border rounded-md p-3 focus:ring-2 focus:ring-primary border-gray-300"
                  >
                    <option value="">Tanlanmagan</option>
                    <option value="Erkak">Erkak</option>
                    <option value="Ayol">Ayol</option>
                  </select>
                ) : (
                  <p className="text-gray-800 border p-3 rounded-md">
                    {userData.gender}
                  </p>
                )}
                {errors.gender && (
                  <p className="text-red-600 text-sm mt-1">{errors.gender}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  Tug‘ilgan sana
                </label>
                {isEditing ? (
                  <input
                    type="date"
                    name="DOB"
                    value={userData.DOB === "Tanlanmagan" ? "" : userData.DOB}
                    onChange={handleChange}
                    max={new Date().toISOString().split("T")[0]}
                    className={`w-full border rounded-md p-3 focus:ring-2 focus:ring-primary ${
                      errors.DOB ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                ) : (
                  <p className="text-gray-800 border p-3 rounded-md">
                    {formatDisplayDate(userData.DOB)}
                  </p>
                )}
                {errors.DOB && (
                  <p className="text-red-600 text-sm mt-1">{errors.DOB}</p>
                )}
              </div>
            </section>
            <section className="flex justify-end gap-4 px-8 py-6 border-t border-gray-100 bg-gray-50">
              {!isEditing ? (
                <button
                  type="Submit"
                  onClick={() => {
                    setUserData((prev) => ({
                      ...prev,
                      phone: formatPhone(prev.phone),
                    }));
                    setIsEditing(true);
                  }}
                  className="px-6 py-3 rounded-md font-semibold text-primary border border-primary hover:bg-primary/5 transition"
                >
                  Tahrirlash
                </button>
              ) : (
                <button
                  type="Submit"
                  onClick={handleSave}
                  className="px-6 py-3 rounded-md font-semibold text-white bg-gradient-to-r from-primary to-secondary shadow hover:opacity-95 transition"
                >
                  Saqlash
                </button>
              )}
            </section>
          </div>
        </main>
      </>
    )
  );
};

export default MyProfile;
