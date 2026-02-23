export const pad2 = (n) => String(n).padStart(2, "0");

export const formatYMD = (dLike = new Date()) => {
  const d = dLike instanceof Date ? dLike : new Date(dLike);
  if (isNaN(d)) return null;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

export const formatHM = (dLike = new Date()) => {
  const d = dLike instanceof Date ? dLike : new Date(dLike);
  if (isNaN(d)) return null;
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export const buildNowSlot = () => {
  const now = new Date();
  return {
    slotDate: formatYMD(now),
    slotTime: formatHM(now),
  };
};

export const diffMinutes = (future, now = new Date()) => {
  const a = future instanceof Date ? future : new Date(future);
  const b = now instanceof Date ? now : new Date(now);
  if (isNaN(a) || isNaN(b)) return null;
  return Math.round((a.getTime() - b.getTime()) / 60000);
};

export const addMinutes = (dLike, mins) => {
  const d = dLike instanceof Date ? new Date(dLike) : new Date(dLike);
  if (isNaN(d)) return null;
  d.setMinutes(d.getMinutes() + Number(mins || 0));
  return d;
};

export const formatDMY = (date) => {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d)) return "—";

  const dd = pad2(d.getDate());
  const mm = pad2(d.getMonth() + 1);
  const yyyy = d.getFullYear();

  return `${dd}-${mm}-${yyyy}`;
};

export const formatDateTimeDMY = (date, time) => {
  if (!date) return "—";
  const d = new Date(`${date}T${time || "00:00"}`);
  if (isNaN(d)) return "—";

  const dd = pad2(d.getDate());
  const mm = pad2(d.getMonth() + 1);
  const yyyy = d.getFullYear();
  const hh = pad2(d.getHours());
  const min = pad2(d.getMinutes());

  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
};

export const formatDateTimeISO = (date) => {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d)) return "—";

  const dd = pad2(d.getDate());
  const mm = pad2(d.getMonth() + 1);
  const yyyy = d.getFullYear();
  const hh = pad2(d.getHours());
  const min = pad2(d.getMinutes());

  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
};
