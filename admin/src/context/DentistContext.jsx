import { createContext, useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export const DentistContext = createContext();

const DentistContextProvider = ({ children }) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL;

  const [dToken, setDToken] = useState(localStorage.getItem("dToken") || "");
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [earnings, setEarnings] = useState({
    today: null,
    week: null,
    month: null,
  });
  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);


  const authHeader = { headers: { dtoken: dToken } };

  const loadProfile = async () => {
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/dentist/profile`,
        authHeader,
      );
      if (data.success) setProfile(data.dentist);
      else toast.error(data.message);
    } catch {
      toast.error("Stomatolog profilini yuklashda xatolik");
    }
  };

  const loadAppointments = async () => {
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/dentist/appointments`,
        authHeader,
      );
      if (data.success) setAppointments(data.appointments || []);
      else toast.error(data.message);
    } catch {
      toast.error("Uchrashuvlarni yuklashda xatolik");
    }
  };

  const loadPatients = async () => {
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/dentist/patients`,
        authHeader,
      );
      if (data.success) setPatients(data.patients || []);
      else toast.error(data.message);
    } catch {
      toast.error("Bemorlarni yuklashda xatolik");
    }
  };

  const loadEarnings = async () => {
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/dentist/earnings-overview`,
        authHeader,
      );
      if (data.success)
        setEarnings(data.overview || { today: null, week: null, month: null });
    } catch {
      toast.error( "Daromad ma'lumotlarini yuklashda xatolik");
    }
  };

    const lookupPatient = async (params = {}) => {
      try {
        const { data } = await axios.get(
          `${backendUrl}/api/dentist/patients/lookup`,
          { ...authHeader, params },
        );
        return data;
      } catch {
        toast.error("Bemorni qidirishda xatolik");
        return { success: false };
      }
    };

    const assignWalkIn = async (payload = {}) => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/dentist/walkin/assign`,
          payload,
          authHeader,
        );

        if (!data?.success) {
          toast.error(data?.message || "Walk-in qo‘shilmadi");
          return data;
        }

        toast.success(data.message || "Walk-in qo‘shildi");
        return data;
      } catch {
        toast.error("Walk-in qo‘shishda xatolik");
        return { success: false };
      }
    };


  const checkoutVisit = async (payload) => {
    try {
      const fd = new FormData();

      fd.append("appointmentId", payload.appointmentId);
      fd.append("diagnosis", payload.diagnosis || "");
      fd.append("procedures", payload.procedures || "");
      fd.append("nextStep", payload.nextStep || "");
      fd.append("nextVisitDate", payload.nextVisitDate || "");
      fd.append("nextVisitTime", payload.nextVisitTime || "");
      fd.append("amount", String(payload.amount ?? 0));
      fd.append("paidNow", String(payload.paidNow ?? 0));

      if (Array.isArray(payload.xrays)) {
        payload.xrays.forEach((file) => fd.append("xrays", file));
      }

      const { data } = await axios.post(
        `${backendUrl}/api/dentist/checkout`,
        fd,
        {
          headers: { dtoken: dToken, "Content-Type": "multipart/form-data" },
        },
      );

      if (!data?.success)
        return { ok: false, message: data?.message || "Checkout xatoligi" };

      toast.success(data.message || "Qabul yakunlandi");
      await loadAppointments();
      await loadEarnings();
      return { ok: true };
    } catch (err) {
      const msg =
        err?.response?.data?.message || "Checkout / to‘lov jarayonida xatolik";
      return { ok: false, message: msg };
    }
  };

  const payAppointmentDebt = async ({ appointmentId, payAmount }) => {
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/dentist/pay-debt`,
        { appointmentId, payAmount },
        authHeader,
      );

      if (!data?.success) {
        return {
          ok: false,
          message: data?.message || "Qarz to‘lovi bajarilmadi",
        };
      }

      toast.success("To‘lov so‘rovi adminga yuborildi");
      await loadAppointments();
      await loadEarnings();
      return { ok: true };
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Qarz to‘lashda xatolik";
      return { ok: false, message: msg };
    }
  };

  const loadDashboard = async ({ mode = "30d", from = "", to = "" } = {}) => {
    if (!dToken) return;

    try {
      setDashboardLoading(true);

      const params = new URLSearchParams();
      params.set("mode", mode);
      if (mode === "custom") {
        if (from) params.set("from", from);
        if (to) params.set("to", to);
      }

      const { data } = await axios.get(
        `${backendUrl}/api/dentist/dashboard-stats?${params.toString()}`,
        authHeader,
      );

      if (data?.success) setDashboard(data);
    } catch {
      toast.error("Dashboard ma'lumotlarini yuklashda xatolik");
    } finally {
      setDashboardLoading(false);
    }
  };


  const [notifications, setNotifications] = useState([]);
  const [notifCount, setNotifCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/dentist/notifications`,
        authHeader,
      );
      if (!data?.success) return;

      const list = data.notifications || [];
      setNotifications(list);
      setNotifCount(list.length);

      if (list.some((n) => n.type === "PAYMENT_CONFIRMED")) {
        await loadAppointments();
        await loadEarnings();
      }
    } catch {
      // silent
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await axios.post(
        `${backendUrl}/api/dentist/notifications/read/${id}`,
        {},
        authHeader,
      );
      await loadNotifications();
    } catch  {
      // silent
    }
  };

  const logoutDentist = () => {
    setDToken("");
    localStorage.removeItem("dToken");
    setProfile(null);
    setAppointments([]);
    setPatients([]);
    setEarnings({ today: null, week: null, month: null });
    setNotifications([]);
    setNotifCount(0);
  };

  useEffect(() => {
    if (!dToken) return;

    loadProfile();
    loadAppointments();
    loadPatients();
    loadEarnings();
    loadNotifications();
    loadDashboard({ mode: "30d" });


    const t = setInterval(() => {
      loadNotifications();
    }, 15000);

    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dToken]);

  return (
    <DentistContext.Provider
      value={{
        backendUrl,
        dToken,
        setDToken,
        profile,
        appointments,
        patients,
        earnings,
        loadProfile,
        loadAppointments,
        loadPatients,
        loadEarnings,
        checkoutVisit,
        payAppointmentDebt,
        dashboard,
        dashboardLoading,
        loadDashboard,
        notifications,
        notifCount,
        loadNotifications,
        markNotificationRead,
        logoutDentist,
        lookupPatient,
        assignWalkIn,
      }}
    >
      {children}
    </DentistContext.Provider>
  );
};

export default DentistContextProvider;
