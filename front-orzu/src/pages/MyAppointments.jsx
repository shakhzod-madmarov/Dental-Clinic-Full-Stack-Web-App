import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import { formatDMY } from "../utils/date";

const MyAppointments = () => {
  const { backendUrl, token } = useContext(AppContext);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/user/my-appointments`,
        { headers: { token } },
      );

      if (data.success) {
        setAppointments(data.appointments || []);
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error("Uchrashuvlarni yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancel = async (id) => {
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/user/cancel-appointment/${id}`,
        {},
        { headers: { token } },
      );

      if (data.success) {
        toast.success(data.message);
        fetchAppointments();
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error("Bekor qilishda xatolik");
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20 text-gray-500">Yuklanmoqda...</div>
    );
  }

  if (!appointments.length) {
    return (
      <div className="text-center py-20 text-gray-600">
        Sizda hozircha uchrashuvlar yo‘q
      </div>
    );
  }

  return (
    <main className="max-w-5xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold text-primary text-center mb-8">
        Mening uchrashuvlarim
      </h1>
      <div className="grid gap-6">
        {appointments.map((item) => {
          const canCancel = !item.cancelled && item.status === "WAITING";

          return (
            <article
              key={item._id}
              className="flex gap-4 bg-white p-4 rounded-xl shadow border"
            >
              <img
                src={
                  item.dentistData?.image
                    ? backendUrl + item.dentistData.image
                    : "/doctor-placeholder.png"
                }
                alt={item.dentistData?.name || "Dentist"}
                className="w-24 h-24 rounded-full object-cover border"
                onError={(e) =>
                  (e.currentTarget.src = "/doctor-placeholder.png")
                }
              />
              <div className="flex-1">
                <h2 className="text-xl font-semibold">
                  {item.dentistData?.name || "—"}
                </h2>
                <p className="text-gray-600">
                  Sana: {formatDMY(item.slotDate)} | Vaqt: {item.slotTime}
                </p>
                {item.createdFrom === "DENTIST" ? (
                  <p className="text-xs text-blue-600 font-semibold mt-1">
                    🦷 Stomatolog tomonidan yozilgan
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 mt-1">
                    👤 Siz tomonidan yozilgan
                  </p>
                )}
                {item.cancelled ? (
                  <p className="text-red-500 font-medium mt-2">
                    Bekor qilingan
                  </p>
                ) : item.status === "IN_PROGRESS" ? (
                  <p className="text-blue-600 font-medium mt-2">
                    Qabul qilinmoqda
                  </p>
                ) : item.status === "DONE" ? (
                  <p className="text-green-600 font-medium mt-2">Yakunlangan</p>
                ) : item.status === "MISSED" ? (
                  <p className="text-gray-500 font-medium mt-2">Kelmagan</p>
                ) : (
                  <button
                    disabled={!canCancel}
                    onClick={() => handleCancel(item._id)}
                    className={`mt-3 px-4 py-2 rounded text-white transition ${
                      canCancel
                        ? "bg-red-500 hover:bg-red-600"
                        : "bg-gray-400 cursor-not-allowed"
                    }`}
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
};

export default MyAppointments;
