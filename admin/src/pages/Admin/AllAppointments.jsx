import { useContext, useEffect, useMemo, useState, Fragment } from "react";
import { AdminContext } from "../../context/AdminContext";
import LiveDentistsBar from "../../components/LiveDentistsBar";
import {
  formatWeekdayDMY,
  formatDateTimeISO,
  isoToday,
} from "../../utils/date";
import { useAppointmentsDayPagination } from "../../hooks/useAppointmentsDayPagination";
import { normalizeText } from "../../utils/text";

const dateToTs = (dateStr) => {
  if (!dateStr) return 0;
  return new Date(`${dateStr}T00:00:00`).getTime();
};

const getStatus = (a) => {
  if (a.cancelled || a.status === "CANCELLED") {
    return ["Bekor qilingan", "bg-red-100 text-red-700"];
  }

  if (a.status === "MISSED") {
    return ["Kelmagan", "bg-gray-200 text-gray-600"];
  }

  if (a.status === "IN_PROGRESS") {
    return ["Qabul qilinmoqda", "bg-blue-50 text-blue-700 border-blue-200"];
  }

  if (a.status === "DONE") {
    const paid = Number(a.financial?.paidAmount || 0);
    const debt = Number(a.financial?.debt || 0);

    if (paid > 0 && debt > 0)
      return ["Yakunlangan (qarz bor)", "bg-yellow-100 text-yellow-800"];

    return ["Yakunlangan", "bg-green-100 text-green-700"];
  }

  return ["Kutilmoqda", "bg-yellow-100 text-yellow-800"];
};

const AllAppointments = () => {
  const {
    aToken,
    appointments,
    getAllAppointments,
    confirmAppointmentArrival,
  } = useContext(AdminContext);

  const [filter, setFilter] = useState("ALL");
  const [customDate, setCustomDate] = useState("");
  const [search, setSearch] = useState("");

  const today = isoToday();
  const todayTs = dateToTs(today);

  const handleConfirmArrival = async (appointmentId) => {
    const res = await confirmAppointmentArrival(appointmentId);
    if (res?.ok) {
      getAllAppointments();
    }
  };

  useEffect(() => {
    if (aToken) getAllAppointments();
  }, [aToken]);

  const filtered = useMemo(() => {
    let list = [...appointments];

    if (filter === "CANCELLED") {
      list = list.filter((a) => a.cancelled || a.status === "CANCELLED");
    }

    if (filter === "PENDING") {
      list = list.filter(
        (a) =>
          !a.cancelled &&
          (a.status === "WAITING" || a.status === "IN_PROGRESS"),
      );
    }

    if (filter === "PAID") {
      list = list.filter(
        (a) =>
          !a.cancelled &&
          a.status === "DONE" &&
          Number(a.financial?.paidAmount || 0) > 0,
      );
    }

    if (filter === "MISSED") {
      list = list.filter((a) => a.status === "MISSED");
    }

    if (customDate) {
      list = list.filter((a) => a.slotDate === customDate);
    }

        if (search) {
          const s = search.toLowerCase();
          const norm = normalizeText(s);

          list = list.filter((a) => {
            const userName = a.userData?.name || "";
            const dentistName = a.dentistData?.name || "";
            const phone = a.userData?.phone || "";

            const userNameLc = userName.toLowerCase();
            const dentistNameLc = dentistName.toLowerCase();

            const userNameNorm = normalizeText(userName);
            const dentistNameNorm = normalizeText(dentistName);

            return (
              userNameLc.includes(s) ||
              dentistNameLc.includes(s) ||
              (norm && userNameNorm.includes(norm)) ||
              (norm && dentistNameNorm.includes(norm)) ||
              phone.includes(s)
            );
          });
        }

    return list;
  }, [appointments, filter, customDate, search]);

const {
  groups: grouped,
  page,
  totalPages,
  nextPage,
  prevPage,
  resetPage,
} = useAppointmentsDayPagination({
  list: filtered,
  todayYMD: today,
  perPageDays: 3,
  pinInProgress: true,
  getStatus: (a) => a?.status,
  getDate: (a) => a?.slotDate,
  getTime: (a) => a?.slotTime,
  sortItems: (x, y) =>
    String(x?.slotTime || "").localeCompare(String(y?.slotTime || "")),
});
  
  useEffect(() => {
    resetPage();
  }, [filter, customDate, search]);

  return (
    <main className="w-full flex justify-center px-4 py-6">
      <section className="w-full max-w-7xl space-y-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-primary">
          Uchrashuvlar (Admin)
        </h1>

        <LiveDentistsBar />

        <div className="flex flex-wrap gap-2">
          {[
            ["ALL", "Hammasi"],
            ["TODAY", "Bugun"],
            ["PENDING", "Kutilmoqda"],
            ["PAID", "To‘langan"],
            ["CANCELLED", "Bekor qilingan"],
            ["MISSED", "Kelmagan"],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => {
                setFilter(k);
                if (k === "TODAY") setCustomDate(today);
              }}
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                filter === k
                  ? "bg-primary text-white"
                  : "bg-gray-200 hover:bg-gray-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="date"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className="border rounded-md px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Bemor / telefon / stomatolog"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border rounded-md px-3 py-2 text-sm w-full sm:w-72"
          />
        </div>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-sm text-gray-600">
            Sahifa: <b>{page}</b> / {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              onClick={prevPage}
              disabled={page <= 1}
              className="px-3 py-2 rounded-lg border text-sm disabled:opacity-50"
            >
              ⬅ Oldingi
            </button>
            <button
              onClick={nextPage}
              disabled={page >= totalPages}
              className="px-3 py-2 rounded-lg border text-sm disabled:opacity-50"
            >
              Keyingi ➡
            </button>
          </div>
        </div>
        <section className="overflow-x-auto bg-white border rounded-xl shadow">
          <table className="w-full text-sm">
            <thead className="bg-primary text-white">
              <tr>
                <th className="p-3 text-left">Bemor</th>
                <th className="p-3 text-left">Stomatolog</th>
                <th className="p-3">Sana</th>
                <th className="p-3">Vaqt</th>
                <th className="p-3">Narx</th>
                <th className="p-3">Qarz</th>
                <th className="p-3">Oxirgi to‘lov</th>
                <th className="p-3">Holat</th>
                <th className="p-3">Harakatlar</th>
              </tr>
            </thead>
            <tbody>
              {grouped.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-gray-500">
                    Uchrashuvlar topilmadi
                  </td>
                </tr>
              )}
              {grouped.map((g) => (
                <Fragment key={g.date}>
                  <tr className="bg-gray-100">
                    <td colSpan={9} className="p-3 font-semibold">
                      {g.date === "IN_PROGRESS"
                        ? "Qabul qilinmoqda"
                        : formatWeekdayDMY(g.date)}
                      {g.date === today && (
                        <span className="ml-2 text-xs text-green-600">
                          (Bugun)
                        </span>
                      )}
                    </td>
                  </tr>
                  {g.items.map((a) => {
                    const [label, badge] = getStatus(a);
                    const fin = a.financial || {};
                    const amount = fin.amount || 0;
                    const debt =
                      fin.debt ?? Math.max(0, amount - (fin.paidAmount || 0));
                    return (
                      <tr key={a._id} className="border-t hover:bg-gray-50">
                        <td className="p-3">
                          <p className="font-medium">
                            {a.userData?.name || "—"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {a.userData?.phone || "—"}
                          </p>
                        </td>
                        <td className="p-3 flex items-center gap-2">
                          <img
                            src={
                              a.dentistData?.image
                                ? `${import.meta.env.VITE_BACKEND_URL}${a.dentistData.image}`
                                : "/doctor-placeholder.png"
                            }
                            className="w-8 h-8 rounded-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = "/doctor-placeholder.png";
                            }}
                          />
                          <span>{a.dentistData?.name || "—"}</span>
                        </td>
                        <td className="p-3 text-center">
                          {formatWeekdayDMY(a.slotDate)}
                        </td>
                        <td className="p-3 text-center">{a.slotTime || "—"}</td>
                        <td className="p-3 text-center font-semibold">
                          {amount.toLocaleString()} so‘m
                        </td>
                        <td className="p-3 text-center font-semibold text-red-600">
                          {debt.toLocaleString()} so‘m
                        </td>
                        <td className="p-3 text-center">
                          {formatDateTimeISO(fin.lastPaidAt)}
                        </td>
                        <td className="p-3 text-center align-middle">
                          <div className="flex justify-center items-center">
                            <span
                              className={`min-w-[120px] h-7 flex items-center justify-center rounded-md text-xs font-semibold border ${badge}`}
                            >
                              {label}
                            </span>
                          </div>
                        </td>

                        <td className="p-3 text-center">
                          {a.status === "WAITING" &&
                            !a.cancelled &&
                            a.slotDate &&
                            dateToTs(a.slotDate) > todayTs && (
                              <button
                                type="button"
                                onClick={() => handleConfirmArrival(a._id)}
                                className="px-3 py-1 text-xs rounded bg-primary text-white hover:bg-primary/90"
                              >
                                Bugun qabul qilindi
                              </button>
                            )}
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </section>
      </section>
    </main>
  );
};

export default AllAppointments;
