import { useEffect, useMemo, useRef, useState } from "react";
import logo from "../assets/logo.png";
import { formatDateTimeDMY_DOT_FromISO } from "../utils/date";

const API_BASE = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/$/, "");
const SCREEN_KEY = import.meta.env.VITE_SCREEN_KEY || "";

const DENTISTS_PER_PAGE = 4;
const FETCH_MS = 2000;
const PAGE_ROTATE_MS = 7000;

const POPUP_SHOW_MS = 5000;
const REMIND_AFTER_MS = 120000;

const SOUND_SRC = "/sounds/airport-call.mp3";

let sharedAudio = null;
const getAudio = () => {
  if (!sharedAudio) {
    sharedAudio = new Audio(SOUND_SRC);
    sharedAudio.preload = "auto";
    sharedAudio.volume = 1.0;
    sharedAudio.playsInline = true;
  }
  return sharedAudio;
};

const stopAudio = () => {
  try {
    const a = getAudio();
    a.pause();
    a.currentTime = 0;
  } catch {}
};

const playOnce = async () => {
  try {
    const a = getAudio();
    a.muted = false;
    a.volume = 1.0;
    a.currentTime = 0;
    await a.play();
    return true;
  } catch {
    return false;
  }
};

const playAirportChime3x = async () => {
  const ok1 = await playOnce();
  setTimeout(() => playOnce(), 800);
  setTimeout(() => playOnce(), 1600);
  return ok1;
};

const safeName = (s) => (String(s || "").trim() ? String(s).trim() : "—");

const requestFullscreen = async () => {
  const el = document.documentElement;

  const fn =
    el.requestFullscreen ||
    el.webkitRequestFullscreen ||
    el.mozRequestFullScreen ||
    el.msRequestFullscreen;

  if (fn) await fn.call(el);
};

const exitFullscreen = async () => {
  const fn =
    document.exitFullscreen ||
    document.webkitExitFullscreen ||
    document.mozCancelFullScreen ||
    document.msExitFullscreen;

  if (fn) await fn.call(document);
};

const toggleFullscreen = async () => {
  try {
    const isFs =
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement;

    if (!isFs) await requestFullscreen();
    else await exitFullscreen();
  } catch {}
};

const isFullscreenNow = () =>
  Boolean(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement,
  );

export default function QueueDisplay() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [page, setPage] = useState(0);

  const [popup, setPopup] = useState(null);
  const [animKey, setAnimKey] = useState(0);

  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== "undefined" ? isFullscreenNow() : false,
  );

  const [soundReady, setSoundReady] = useState(true);

  const showingRef = useRef(false);
  const popupQueueRef = useRef([]);
  const lastRemindAtRef = useRef(new Map());
  const lastSeenNextIdRef = useRef(new Map());
  const lastSeenCurrentIdRef = useRef(new Map());

  const url = `${API_BASE}/api/public/queue?key=${encodeURIComponent(
    SCREEN_KEY,
  )}`;

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(isFullscreenNow());

    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    document.addEventListener("mozfullscreenchange", onFsChange);
    document.addEventListener("MSFullscreenChange", onFsChange);

    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
      document.removeEventListener("mozfullscreenchange", onFsChange);
      document.removeEventListener("MSFullscreenChange", onFsChange);
    };
  }, []);

  useEffect(() => {
    getAudio();

    const onUserGesture = async () => {
      const ok = await playOnce();
      stopAudio();
      setSoundReady(ok);
    };

    window.addEventListener("click", onUserGesture, { once: true });
    window.addEventListener("touchstart", onUserGesture, { once: true });
    window.addEventListener("keydown", onUserGesture, { once: true });

    return () => {
      window.removeEventListener("click", onUserGesture);
      window.removeEventListener("touchstart", onUserGesture);
      window.removeEventListener("keydown", onUserGesture);
    };
  }, []);

  useEffect(() => {
    let alive = true;

    const enqueuePopup = (item, reason = "normal") => {
      if (!item?.dentistId) return;

      const existsInQueue = popupQueueRef.current.some(
        (x) =>
          x.dentistId === item.dentistId &&
          x.queueNo === item.queueNo &&
          x.patientName === item.patientName,
      );

      const isCurrentlyShowingSame =
        popup?.dentistId === item.dentistId &&
        popup?.queueNo === item.queueNo &&
        popup?.patientName === item.patientName;

      if (existsInQueue || isCurrentlyShowingSame) return;

      if (reason === "urgent") popupQueueRef.current.unshift(item);
      else popupQueueRef.current.push(item);
    };

    const fetchQueue = async () => {
      try {
        setErr("");

        if (!API_BASE) {
          setErr("VITE_BACKEND_URL yo‘q (.env tekshiring)");
          return;
        }
        if (!SCREEN_KEY) {
          setErr("VITE_SCREEN_KEY yo‘q (.env tekshiring)");
          return;
        }

        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          throw new Error(`HTTP ${res.status}: ${txt || res.statusText}`);
        }

        const json = await res.json();
        if (!json?.success) throw new Error(json?.message || "Backend error");

        const dentists = Array.isArray(json.dentists) ? json.dentists : [];
        const now = Date.now();

        for (const d of dentists) {
          const dentistId = String(d?.dentist?.id || "");
          if (!dentistId) continue;

          const currentId = d?.current?.appointmentId
            ? String(d.current.appointmentId)
            : "";

          const nextId = d?.next?.appointmentId
            ? String(d.next.appointmentId)
            : "";

          const prevCurrentId =
            lastSeenCurrentIdRef.current.get(dentistId) || "";
          const prevNextId = lastSeenNextIdRef.current.get(dentistId) || "";

          lastSeenCurrentIdRef.current.set(dentistId, currentId);
          lastSeenNextIdRef.current.set(dentistId, nextId);

          const canCallNow =
            !currentId && Boolean(nextId) && Boolean(d?.next?.shouldCall);

          const justFinished = Boolean(prevCurrentId) && canCallNow;
          const nextChangedWhileIdle = canCallNow && nextId !== prevNextId;

          if (justFinished || nextChangedWhileIdle) {
            enqueuePopup(
              {
                dentistId,
                dentistName: safeName(d?.dentist?.name),
                queueNo: d?.next?.queueNo ?? "—",
                patientName: safeName(d?.next?.patient?.name),
              },
              "urgent",
            );
            lastRemindAtRef.current.set(dentistId, now);
          }

          if (canCallNow) {
            const last = lastRemindAtRef.current.get(dentistId) || 0;
            if (now - last >= REMIND_AFTER_MS) {
              enqueuePopup(
                {
                  dentistId,
                  dentistName: safeName(d?.dentist?.name),
                  queueNo: d?.next?.queueNo ?? "—",
                  patientName: safeName(d?.next?.patient?.name),
                },
                "normal",
              );
              lastRemindAtRef.current.set(dentistId, now);
            }
          } else {
            lastRemindAtRef.current.set(dentistId, 0);
          }
        }

        const sorted = [...dentists].sort((a, b) => {
          const aCallable = !a.current && a.next && a.next.shouldCall;
          const bCallable = !b.current && b.next && b.next.shouldCall;

          if (aCallable && !bCallable) return -1;
          if (!aCallable && bCallable) return 1;

          const aBusy = !!a.current;
          const bBusy = !!b.current;
          if (aBusy && !bBusy) return -1;
          if (!aBusy && bBusy) return 1;

          return safeName(a?.dentist?.name).localeCompare(
            safeName(b?.dentist?.name),
          );
        });

        if (alive) setData({ ...json, dentists: sorted });
      } catch (e) {
        if (alive) setErr(e?.message || "Network error");
      }
    };

    fetchQueue();
    const t = setInterval(fetchQueue, FETCH_MS);

    return () => {
      alive = false;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, popup]);

  useEffect(() => {
    const tick = async () => {
      if (showingRef.current) return;

      const nextItem = popupQueueRef.current.shift();
      if (!nextItem) return;

      showingRef.current = true;
      setPopup(nextItem);

      const ok = await playAirportChime3x();
      setSoundReady(ok);

      setTimeout(() => {
        setPopup(null);
        showingRef.current = false;
      }, POPUP_SHOW_MS);
    };

    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, []);

  const totalPages = useMemo(() => {
    const len = data?.dentists?.length || 0;
    return Math.max(1, Math.ceil(len / DENTISTS_PER_PAGE));
  }, [data]);

  const pageDentists = useMemo(() => {
    const list = data?.dentists || [];
    const start = page * DENTISTS_PER_PAGE;
    return list.slice(start, start + DENTISTS_PER_PAGE);
  }, [data, page]);

  useEffect(() => {
    const t = setInterval(() => {
      setPage((p) => (p + 1 >= totalPages ? 0 : p + 1));
      setAnimKey((k) => k + 1);
    }, PAGE_ROTATE_MS);
    return () => clearInterval(t);
  }, [totalPages]);

  if (!data) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-grayLight text-grayDark">
        <div className="text-3xl font-extrabold">Yuklanmoqda...</div>
        {err ? (
          <div className="mt-6 p-4 rounded-2xl border border-thirdary/30 bg-white max-w-2xl text-center">
            <div className="text-thirdary font-bold">Xatolik:</div>
            <div className="mt-2 text-sm whitespace-pre-wrap">{err}</div>
            <div className="mt-3 text-xs text-grayDark/60">URL: {url}</div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-grayLight text-grayDark relative overflow-hidden">
      {!soundReady ? (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[80]">
          <button
            onClick={async () => {
              const ok = await playAirportChime3x();
              stopAudio();
              setSoundReady(ok);
            }}
            className="bg-white/95 border border-grayDark/10 shadow-xl rounded-2xl px-6 py-3 text-sm font-extrabold"
          >
            Ovoz yoqilmagan — bosing (TV/Browser)
          </button>
        </div>
      ) : null}

      <div className="flex items-center justify-between px-20 py-5 bg-white border-b border-b-gray-300">
        <div className="flex items-center gap-4">
          <img src={logo} alt="logo" className="h-14" />
          <div className="text-3xl font-extrabold tracking-wide text-primary">
            Orzu Stoma Denta
          </div>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-2xl font-bold text-grayDark">
            {data?.serverTime
              ? formatDateTimeDMY_DOT_FromISO(data.serverTime)
              : "—"}
          </div>
          {!isFullscreen ? (
            <button
              onClick={async () => {
                await toggleFullscreen();
                const ok = await playAirportChime3x();
                stopAudio();
                setSoundReady(ok);
              }}
              className="border border-thirdary text-thirdary px-5 py-2 rounded-[20px] font-semibold hover:bg-thirdary hover:text-white transition"
            >
              Fullscreen
            </button>
          ) : null}
        </div>
      </div>
      <div className="px-14 mt-10">
        <div className="grid grid-cols-3 text-center text-grayDark/60 text-sm mb-5 uppercase tracking-widest">
          <div>Shifokor</div>
          <div>Qabulda</div>
          <div>Keyingi</div>
        </div>
        <div
          key={animKey}
          className="animate-[slideIn_450ms_ease-out]"
          style={{ animation: "slideIn 450ms ease-out" }}
        >
          <style>{`
            @keyframes slideIn {
              from { opacity: 0; transform: translateX(18px); }
              to   { opacity: 1; transform: translateX(0); }
            }
          `}</style>
          <div className="space-y-5">
            {pageDentists.map((d) => {
              const dentistId = String(d?.dentist?.id || "");
              const dentistName = safeName(d?.dentist?.name);

              const img = d?.dentist?.image
                ? `${API_BASE}${d.dentist.image}`
                : "";

              const curNo = d?.current?.queueNo ? `#${d.current.queueNo}` : "—";
              const curName = d?.current?.patient?.name
                ? safeName(d.current.patient.name)
                : "";

              const nextNo = d?.next?.queueNo ? `#${d.next.queueNo}` : "—";
              const nextName = d?.next?.patient?.name
                ? safeName(d.next.patient.name)
                : "";

              const isBusy = Boolean(d?.current);
              const hasNext = Boolean(d?.next);
              const isCallable =
                !isBusy && hasNext && Boolean(d?.next?.shouldCall);
              const isScheduledWaiting = !isBusy && hasNext && !isCallable;

              return (
                <div
                  key={dentistId}
                  className={[
                    "flex items-stretch gap-6 bg-white border rounded-3xl px-7 py-6 shadow-sm",
                    isCallable ? "border-thirdary/60" : "border-grayDark/10",
                  ].join(" ")}
                >
                  <div className="flex flex-[1.6] items-center gap-4">
                    {img ? (
                      <img
                        src={img}
                        alt=""
                        className="w-14 h-14 rounded-2xl object-cover border border-grayDark/10"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-grayLight border border-grayDark/10" />
                    )}

                    <div className="text-left">
                      <div className="text-2xl font-extrabold leading-tight">
                        {dentistName}
                      </div>

                      <div className="mt-1 flex items-center gap-2">
                        {isBusy ? (
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-secondary/10 text-secondary">
                            QABULDA
                          </span>
                        ) : isCallable ? (
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-thirdary/10 text-thirdary">
                            NAVBAT BOR
                          </span>
                        ) : isScheduledWaiting ? (
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
                            BAND
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-grayDark/5 text-grayDark/70">
                            BO‘SH
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col items-center justify-center text-center">
                    <div className="text-secondary font-extrabold text-6xl leading-none">
                      {curNo}
                    </div>
                    <div className="mt-2 text-3xl font-extrabold text-grayDark leading-tight">
                      {curName}
                    </div>
                    <div className="mt-1 text-sm text-grayDark/55">
                      {d?.current ? "Qabulda" : ""}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col items-center justify-center text-center">
                    <div className="text-thirdary font-extrabold text-6xl leading-none">
                      {nextNo}
                    </div>
                    <div className="mt-2 text-3xl font-extrabold text-grayDark leading-tight">
                      {nextName}
                    </div>
                    <div className="mt-1 text-sm text-grayDark/55">
                      {hasNext && isCallable ? "Keyingi" : ""}
                    </div>
                  </div>
                </div>
              );
            })}

            {!pageDentists.length ? (
              <div className="bg-white border border-grayDark/10 rounded-3xl p-10 text-center text-grayDark/60">
                Hozircha shifokorlar ro‘yxati yo‘q.
              </div>
            ) : null}
          </div>
        </div>

        {totalPages > 1 ? (
          <div className="flex justify-center mt-8 gap-3">
            {Array.from({ length: totalPages }).map((_, i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-full ${
                  i === page ? "bg-primary" : "bg-grayDark/20"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      {popup ? (
        <div className="fixed inset-0 bg-primary/20 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white border-[6px] border-thirdary rounded-[44px] px-24 py-16 text-center shadow-2xl">
            <div className="text-grayDark tracking-widest text-xl font-extrabold">
              KEYINGI BEMOR
            </div>

            <div className="text-[120px] font-extrabold text-thirdary mt-4 animate-pulse leading-none">
              #{popup.queueNo}
            </div>

            <div className="text-6xl font-extrabold mt-6 text-grayDark leading-tight">
              {popup.patientName}
            </div>

            <div className="text-3xl mt-6 text-grayDark">
              Iltimos,{" "}
              <span className="text-secondary font-extrabold">
                {popup.dentistName}
              </span>{" "}
              huzuriga o‘ting
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
