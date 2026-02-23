export const pad2 = (n) => String(n).padStart(2, "0");

const weekdayUz = [
  "Yakshanba",
  "Dushanba",
  "Seshanba",
  "Chorshanba",
  "Payshanba",
  "Juma",
  "Shanba",
];

const safeParse = (v) => {
  if (!v) return null;

  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const d = new Date(`${v}T00:00:00`);
    return isNaN(d) ? null : d;
  }

  const d = new Date(v);
  return isNaN(d) ? null : d;
};

export const formatDMY = (date) => {
  const d = safeParse(date);
  if (!d) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
};

export const formatDateTimeDMY = (date, time) => {
  if (!date) return "—";
  const t = time || "00:00";
  const d = new Date(`${date}T${t}`);
  if (isNaN(d)) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${pad2(
    d.getHours(),
  )}:${pad2(d.getMinutes())}`;
};

export const formatDateTimeISO = (iso) => {
  const d = safeParse(iso);
  if (!d) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${pad2(
    d.getHours(),
  )}:${pad2(d.getMinutes())}`;
};

export const formatWeekdayDMY = (isoDate) => {
  const d = safeParse(isoDate);
  if (!d) return "—";
  return `${weekdayUz[d.getDay()]}, ${formatDMY(isoDate)}`;
};

export const isoToday = () => new Date().toISOString().split("T")[0];

export const formatTime24FromISO = (iso) => {
  const d = safeParse(iso);
  if (!d) return "—";
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export const formatDMY_DOT_FromISO = (iso) => {
  const d = safeParse(iso);
  if (!d) return "—";
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`;
};

export const formatDateTimeDMY_DOT_FromISO = (iso) => {
  const d = safeParse(iso);
  if (!d) return "—";
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(
    d.getHours(),
  )}:${pad2(d.getMinutes())}`;
};

export const formatDateTimeDMY_DOT_WithDot = formatDateTimeDMY_DOT_FromISO;
