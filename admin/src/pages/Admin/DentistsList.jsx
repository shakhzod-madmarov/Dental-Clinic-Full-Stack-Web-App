import { useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import { AdminContext } from "../../context/AdminContext";

const DentistsList = () => {
  const { dentists, aToken, getAllDentists, backendUrl } =
    useContext(AdminContext);

  useEffect(() => {
    if (aToken) getAllDentists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aToken]);

  return (
    <main className="w-full flex justify-center bg-gray-50 py-10 px-4 sm:px-8">
      <section aria-label="Stomatologlar roʻyxati" className="w-full max-w-6xl">
        <h1 className="text-3xl text-center font-bold text-primary mb-8">
          Stomatologlar ro‘yxati
        </h1>

        {dentists?.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-center text-gray-500 text-lg">
              Hozircha stomatologlar mavjud emas.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {dentists.map((dentist, index) => {
              const specialityText = Array.isArray(dentist.speciality)
                ? dentist.speciality.join(", ")
                : dentist.speciality || "Mutaxassislik ko‘rsatilmagan";

              return (
                <li key={dentist._id || index} className="flex justify-center">
                  <Link
                    to={`/all-dentists/${dentist._id}`}
                    className="w-full max-w-sm bg-white rounded-xl shadow-md border border-gray-100 p-6 flex flex-col items-center text-center hover:shadow-lg transition"
                    aria-label={`${dentist.name} Akkauntga o‘tish`}
                  >
                    <figure className="mb-5">
                      <img
                        src={
                          dentist.image
                            ? backendUrl + dentist.image
                            : "/doctor-placeholder.png"
                        }
                        alt={dentist.name}
                        className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-primary/10 shadow-sm"
                        loading="lazy"
                        onError={(e) =>
                          (e.currentTarget.src = "/doctor-placeholder.png")
                        }
                      />
                    </figure>
                    <div className="mb-1">
                      <h2 className="text-lg sm:text-xl font-semibold text-gray-800">
                        {index + 1}. {dentist.name}
                      </h2>
                    </div>
                    <p className="text-sm text-gray-600 italic">
                      {specialityText}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
};

export default DentistsList;
