import { useContext, useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import { formatDMY } from "../utils/date";

const pad2 = (n) => String(n).padStart(2, "0");

const weekdayNamesUz = [
  "Yakshanba",
  "Dushanba",
  "Seshanba",
  "Chorshanba",
  "Payshanba",
  "Juma",
  "Shanba",
];

const Appointment = () => {
  const { dentistId } = useParams();
  const { dentists, backendUrl, token } = useContext(AppContext);

  const [selectedDentist, setSelectedDentist] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [selectedTime, setSelectedTime] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const found = dentists.find((d) => d._id === dentistId);
    setSelectedDentist(found || null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [dentists, dentistId]);

  useEffect(() => {
    const fetchAvailability = async () => {
      if (!selectedDentist) return;

      setLoading(true);
      setSelectedDayIndex(0);
      setSelectedTime("");

      try {
        const { data } = await axios.get(
          `${backendUrl}/api/user/availability`,
          {
            params: { dentistID: dentistId, days: 10 },
          },
        );

        if (data.success) {
          setAvailability(data.availability || []);
        } else {
          toast.error(data.message || "Vaqtlarni yuklashda xatolik");
        }
      } catch {
        toast.error("Vaqtlarni yuklashda xatolik");
      } finally {
        setLoading(false);
      }
    };

    fetchAvailability();
  }, [backendUrl, dentistId, selectedDentist]);

  const hasDays = availability.length > 0;

  const selectedDay = useMemo(
    () => (hasDays ? availability[selectedDayIndex] : null),
    [availability, selectedDayIndex, hasDays],
  );

  const formatDayLabel = (slotDate) => {
    const d = new Date(`${slotDate}T00:00:00`);
    const dayName = weekdayNamesUz[d.getDay()];
    return `${dayName.slice(0, 2)} ${pad2(d.getDate())}.${pad2(
      d.getMonth() + 1,
    )}`;
  };

  const bookNow = async () => {
    if (!token) {
      toast.error("Avval tizimga kiring");
      return navigate("/login");
    }

    if (!selectedDay || !selectedTime) {
      return toast.error("Sana va vaqtni tanlang");
    }

    try {
      const { data } = await axios.post(
        `${backendUrl}/api/user/book-appointment`,
        {
          dentistID: dentistId,
          slotDate: selectedDay.slotDate,
          slotTime: selectedTime,
        },
        { headers: { token } },
      );

      if (data.success) {
        toast.success("Uchrashuv muvaffaqiyatli band qilindi");
        navigate("/myappointments");
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error("Band qilishda xatolik");
    }
  };

  if (!selectedDentist && !loading) {
    return (
      <main className="max-w-5xl mx-auto py-16 text-center">
        <p className="text-red-500">Stomatolog topilmadi</p>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <article className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <figure className="flex justify-center items-center bg-gray-50 p-4 sm:p-6">
            <img
              src={
                selectedDentist?.image
                  ? backendUrl + selectedDentist.image
                  : "/doctor-placeholder.png"
              }
              alt={selectedDentist?.name}
              className="w-full max-w-[520px] aspect-[4/3] object-cover rounded-2xl shadow-md"
              onError={(e) => (e.currentTarget.src = "/doctor-placeholder.png")}
            />
          </figure>
          <section className="p-5 sm:p-8 flex flex-col gap-5">
            <header>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary">
                {selectedDentist?.name}
              </h1>
              <p className="text-gray-500 mt-1 text-sm sm:text-base">
                {selectedDentist?.speciality || "Stomatolog"}
              </p>
            </header>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Maʼlumoti</p>
                <p className="font-semibold">
                  {selectedDentist?.degree || "—"}
                </p>
              </div>
              <div>
                <p className="text-gray-400">Tajriba</p>
                <p className="font-semibold">
                  {selectedDentist?.experience || "—"} yil
                </p>
              </div>
            </div>
            <div>
              <p className="text-gray-400 text-sm mb-1">Shifokor haqida</p>
              <p className="text-gray-700 leading-relaxed text-sm sm:text-base">
                {selectedDentist?.about}
              </p>
            </div>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>🕘 Onlayn qabul: 08:00 – 17:00</li>
              <li>☕ Tushlik: 12:00 – 13:00</li>
              <li>📅 Yakshanba: onlayn bron yopiq</li>
              <li className="mt-2 text-gray-500">
                Agar sizga kerakli vaqtda onlayn bron mavjud bo‘lmasa, iltimos,
                klinikamizga qo‘ng‘iroq qilib administrator bilan bog‘laning.
              </li>
            </ul>
          </section>
        </div>
      </article>
      <section className="mt-10 sm:mt-12 bg-white rounded-2xl shadow p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-semibold text-primary text-center mb-5 sm:mb-6">
          Uchrashuv vaqtini tanlang
        </h2>

        {loading ? (
          <p className="text-center text-gray-500">Yuklanmoqda...</p>
        ) : !hasDays ? (
          <p className="text-center text-gray-500 max-w-xl mx-auto">
            Hozircha onlayn bo‘sh vaqtlar yo‘q.
          </p>
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto pb-3 justify-start sm:justify-center snap-x snap-mandatory">
              {availability.map((day, idx) => {
                const isActive = idx === selectedDayIndex;
                const isDisabled = !day?.slots?.length;

                return (
                  <button
                    key={day.slotDate}
                    onClick={() => {
                      setSelectedDayIndex(idx);
                      setSelectedTime("");
                    }}
                    className={`shrink-0 snap-start px-4 py-2 rounded-full text-sm border transition ${
                      isActive
                        ? "bg-primary text-white border-primary"
                        : "bg-gray-100 hover:bg-gray-200"
                    } ${isDisabled ? "opacity-70" : ""}`}
                    title={isDisabled ? "Bu kunda bo‘sh vaqt yo‘q" : ""}
                  >
                    {formatDayLabel(day.slotDate)}
                  </button>
                );
              })}
            </div>
            {!selectedDay?.slots?.length ? (
              <p className="mt-6 text-center text-gray-500">
                Bu kunda onlayn bo‘sh vaqt yo‘q. Boshqa kunni tanlang yoki
                klinikaga qo‘ng‘iroq qiling.
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {selectedDay.slots.map((time) => (
                  <button
                    key={time}
                    onClick={() => setSelectedTime(time)}
                    className={`py-3 rounded-xl border text-sm font-medium transition ${
                      selectedTime === time
                        ? "bg-primary text-white border-primary scale-[1.02]"
                        : "bg-white hover:bg-gray-100"
                    }`}
                  >
                    {time}
                  </button>
                ))}
              </div>
            )}
            {selectedTime && (
              <div className="mt-10 text-center">
                <p className="text-gray-700 mb-4">
                  Tanlangan vaqt:
                  <br />
                  <strong className="text-primary text-base sm:text-lg">
                    {formatDMY(selectedDay.slotDate)} / {selectedTime}
                  </strong>
                </p>
                <button
                  onClick={bookNow}
                  className="w-full sm:w-auto px-10 sm:px-12 py-3 rounded-2xl bg-primary text-white font-semibold hover:opacity-90"
                >
                  Tasdiqlash
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
};

export default Appointment;
