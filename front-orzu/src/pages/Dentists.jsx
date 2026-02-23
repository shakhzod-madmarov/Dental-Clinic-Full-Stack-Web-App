import { useContext, useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";

const specialityList = [
  "Ayol Stomatolog",
  "Terapevtik stomatologiya (Tish terapevti)",
  "Ortodontiya",
  "Ortopedik stomatologiya",
  "Jarrohlik stomatologiya (Stomatolog-xirurgiya)",
  "Parodontologiya",
  "Bolalar stomatologiyasi (Pedodontiya)",
  "Implantologiya",
  "Estetik stomatologiya",
  "Rentgenologiya",
];

const normalize = (s = "") => s.toString().trim().toLowerCase();

const Dentists = () => {
  const { speciality: specialityParam } = useParams();
  const navigate = useNavigate();
  const { dentists, backendUrl } = useContext(AppContext);

  const decodedParam = specialityParam
    ? decodeURIComponent(specialityParam)
    : "";

  const [selectedSpeciality, setSelectedSpeciality] = useState(decodedParam);
  const [filteredDentists, setFilteredDentists] = useState(dentists || []);

  useEffect(() => {
    const param = specialityParam ? decodeURIComponent(specialityParam) : "";
    setSelectedSpeciality(param);

    if (param) {
      if (normalize(param) === normalize("Ayol Stomatolog")) {
        setFilteredDentists(
          (dentists || []).filter((d) => d.gender === "female"),
        );
      } else {
        setFilteredDentists(
          (dentists || []).filter((d) => {
            if (!d.speciality) return false;
            const specs = Array.isArray(d.speciality)
              ? d.speciality
              : [d.speciality];
            const paramNorm = normalize(param);
            return specs.some(
              (spec) =>
                normalize(spec).includes(paramNorm) ||
                paramNorm.includes(normalize(spec)),
            );
          }),
        );
      }
    } else {
      setFilteredDentists(dentists || []);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [specialityParam, dentists]);

  const navigateToSpeciality = (spec) => {
    if (!spec) navigate("/dentists");
    else navigate(`/dentists/${encodeURIComponent(spec)}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-10">
      <header className="mb-6 text-center">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-primary">
          {selectedSpeciality
            ? `${selectedSpeciality} yo‘nalishi uchun Stomatologlar`
            : "Hamma Stomatologlar"}
        </h1>
      </header>
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        <aside className="w-full lg:w-1/4">
          <div className="bg-white p-4 rounded-lg shadow-sm lg:sticky lg:top-20 max-h-[400px] lg:max-h-none overflow-y-auto">
            <h2 className="font-semibold mb-4 text-lg">Mutaxassisliklar</h2>
            <ul className="space-y-2">
              <li
                onClick={() => navigateToSpeciality("")}
                className={`cursor-pointer px-3 py-2 rounded-md transition text-sm ${
                  !selectedSpeciality
                    ? "bg-thirdary text-white font-semibold"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                Hamma Stomatologlar
              </li>
              {specialityList.map((spec) => {
                const active =
                  normalize(selectedSpeciality) === normalize(spec);

                return (
                  <li
                    key={spec}
                    onClick={() => navigateToSpeciality(spec)}
                    className={`cursor-pointer px-3 py-2 rounded-md transition text-sm ${
                      active
                        ? "bg-thirdary text-white font-semibold"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {spec}
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
        <main className="w-full lg:w-3/4">
          {filteredDentists.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-gray-500">
                Bu mutaxassislik bo‘yicha stomatologlar topilmadi.
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredDentists.map((dentist) => (
                <li
                  key={dentist._id}
                  className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden text-center flex flex-col items-center p-6"
                >
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden mb-4 border-4 border-primary/10">
                    <img
                      src={backendUrl + dentist.image}
                      alt={dentist.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">
                    {dentist.name}
                  </h3>

                  <Link
                    to={`/appointment/${dentist._id}`}
                    className="mt-auto w-full bg-primary text-white px-4 py-2.5 rounded-lg hover:bg-secondary transition font-medium"
                  >
                    Uchrashuv Belgilash
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
};

export default Dentists;
