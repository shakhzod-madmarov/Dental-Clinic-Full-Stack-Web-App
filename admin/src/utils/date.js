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

const parseDMYString = (s) => {
  const m = String(s).match(/^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
  if (!m) return null;

  const [, dd, mm, yyyy, hh = "00", min = "00"] = m;
  const iso = `${yyyy}-${mm}-${dd}T${hh}:${min}:00`;
  const d = new Date(iso);
  return isNaN(d) ? null : d;
};

const parseYMDString = (s) => {
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})$/);
  if (!m) return null;

  const [, yyyy, mm, dd, hh, min] = m;
  const iso = `${yyyy}-${mm}-${dd}T${hh}:${min}:00`;
  const d = new Date(iso);
  return isNaN(d) ? null : d;
};

export const formatDMY = (date) => {
  const d = safeParse(date) || parseDMYString(date);
  if (!d) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
};

export const formatDateTimeISO = (iso) => {
  const d = safeParse(iso) || parseDMYString(iso) || parseYMDString(iso);
  if (!d) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${pad2(
    d.getHours(),
  )}:${pad2(d.getMinutes())}`;
};

export const formatDateTimeDMY = (date, time) => {
  if (!date) return "—";

  const s = String(date);

  if (s.includes("T")) {
    return formatDateTimeISO(s);
  }

  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}$/.test(s)) {
    return formatDateTimeISO(s);
  }

  if (/^\d{2}-\d{2}-\d{4}/.test(s)) {
    if (/^\d{2}-\d{2}-\d{4}$/.test(s) && time) {
      return formatDateTimeISO(`${s} ${time}`);
    }
    return formatDateTimeISO(s);
  }

  const t = time || "00:00";
  const d = new Date(`${s}T${t}:00`);
  if (isNaN(d)) return "—";

  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${pad2(
    d.getHours(),
  )}:${pad2(d.getMinutes())}`;
};

export const formatWeekdayDMY = (val) => {
  const d = safeParse(val) || parseDMYString(val) || parseYMDString(val);
  if (!d) return "—";
  return `${weekdayUz[d.getDay()]}, ${formatDMY(d)}`;
};

export const isoToday = () => new Date().toISOString().split("T")[0];

export const formatAnyDateTimeDMY = (val) => {
  if (!val) return "—";
  return formatDateTimeISO(val);
};
