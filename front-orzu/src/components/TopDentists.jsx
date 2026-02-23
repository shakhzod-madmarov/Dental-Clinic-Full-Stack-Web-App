import { useNavigate } from "react-router-dom";
import { useContext } from "react";
import { AppContext } from "../context/AppContext";

const TopDentists = () => {
  const navigate = useNavigate();
    const { dentists, backendUrl } = useContext(AppContext);


  return (
    <section
      id="top-dentists"
      className="my-20 px-4 sm:px-8 lg:px-12 text-center bg-gradient-to-b from-gray-50 to-white py-16"
    >
      <div className="max-w-3xl mx-auto mb-10">
        <h2 className="text-3xl md:text-4xl font-extrabold text-primary mb-4 tracking-tight">
          Eng Yaxshi Stomatologlar
        </h2>
        <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
          Ajoyib yordam ko‘rsatishga bag‘ishlangan tajribali stomatologlarimiz
          bilan tanishing. Ular sizning sog‘lom va chiroyli tabassumingiz uchun
          professional xizmat ko‘rsatadi.
        </p>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 place-items-center max-w-6xl mx-auto">
        {dentists.slice(0, 8).map((dentist, index) => (
          <li
            key={index}
            onClick={() => navigate(`/appointment/${dentist._id}`)}
            className="cursor-pointer group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl 
                       transition-all duration-500 border border-gray-100 hover:border-primary/40 w-full max-w-xs"
          >
            <div className="flex flex-col items-center justify-center p-6 pb-4">
              <div
                className="w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden border-4 border-white shadow-md 
                              group-hover:scale-105 group-hover:border-primary/40 transition-all duration-500"
              >
                <img
                  src={backendUrl + dentist.image}
                  alt={dentist.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="px-5 pb-6 text-center">
              <h3 className="text-lg sm:text-xl font-semibold text-gray-800 group-hover:text-primary transition-colors">
                {dentist.name}
              </h3>
            </div>
            <div className="h-1 bg-gradient-to-r from-primary to-secondary opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
          </li>
        ))}
      </ul>
      <button
        onClick={() => navigate("/dentists")}
        className="mt-12 px-8 sm:px-10 py-3.5 bg-primary text-white font-semibold rounded-full
                   hover:bg-secondary transition-all duration-300 shadow-md hover:shadow-lg active:scale-95"
      >
        Barcha stomatologlarni ko‘rish
      </button>
    </section>
  );
};

export default TopDentists;
