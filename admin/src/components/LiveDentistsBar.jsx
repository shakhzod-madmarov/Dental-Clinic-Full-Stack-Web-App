import { useContext, useEffect, useState } from "react";
import { AdminContext } from "../context/AdminContext";
import WalkInModal from "./WalkInModal";

const Badge = ({ work }) => {
  const next = work?.next;

  if (next && typeof next.minutesLeft === "number" && next.showInAdmin) {
    return (
      <span className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-800">
        Keyingi bemor: {next.minutesLeft} daqiqa qoldi
      </span>
    );
  }

  if (work?.state === "BUSY") {
    return (
      <span className="text-xs px-2 py-1 rounded bg-red-100 text-red-700">
        BAND
      </span>
    );
  }

  return (
    <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700">
      BO‘SH
    </span>
  );
};

const LiveDentistsBar = () => {
  const { getLiveDentistsStatus, assignWalkIn, backendUrl } =
    useContext(AdminContext);

  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    const res = await getLiveDentistsStatus();
    setList(res);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  const sendWalkIn = async (payload) => {
    const res = await assignWalkIn(payload);

    if (res.success) {
      setSelected(null);
      load();
    }
  };

  return (
    <div className="mb-6">
      <div className="flex items-end justify-between gap-3 mb-3">
        <h3 className="text-lg font-semibold">Stomatologlar holati (Live)</h3>
        <button
          onClick={load}
          className="text-sm px-3 py-2 rounded-lg bg-gray-200 hover:bg-gray-300"
        >
          Yangilash
        </button>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {list.map(({ dentist, work }) => (
          <div
            key={dentist._id}
            className="min-w-[320px] bg-white border rounded-2xl shadow-sm p-4"
          >
            <div className="flex items-center gap-3">
              <img
                src={
                  dentist.image
                    ? backendUrl + dentist.image
                    : "/doctor-placeholder.png"
                }
                alt={dentist.name}
                className="w-14 h-14 rounded-full object-cover border"
              />
              <div className="flex-1">
                <p className="font-semibold">{dentist.name}</p>
                <p className="text-xs text-gray-500">
                  ID:{" "}
                  <span className="font-medium">
                    {dentist.dentistId || "—"}
                  </span>
                </p>
              </div>
              <Badge work={work} />
            </div>
            <div className="mt-3 text-sm text-gray-700 space-y-1">
              <p>
                <span className="font-medium">{dentist.phone || "—"}</span>
              </p>
              <p>
                <span className="font-medium">{dentist.email || "—"}</span>
              </p>
            </div>
            <button
              onClick={() => setSelected({ dentist, work })}
              className={`mt-4 w-full px-3 py-2 rounded-xl text-sm font-medium ${
                work.state === "BUSY"
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "bg-primary text-white hover:opacity-90"
              }`}
            >
              {work.state === "BUSY"
                ? "Majburan Walk-in yuborish"
                : "Walk-in yuborish"}
            </button>
          </div>
        ))}
      </div>
      {selected && (
        <WalkInModal
          dentist={selected.dentist}
          isBusy={selected.work?.state === "BUSY"}
          onClose={() => setSelected(null)}
          onSubmit={async (payload) => {
            await sendWalkIn({ dentistID: selected.dentist._id, ...payload });
          }}
        />
      )}
    </div>
  );
};

export default LiveDentistsBar;
