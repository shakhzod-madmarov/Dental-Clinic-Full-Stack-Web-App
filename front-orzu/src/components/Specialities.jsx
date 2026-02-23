import { specialityData } from "../assets/assets";
import { useNavigate } from "react-router-dom";

const Specialities = () => {
  const navigate = useNavigate();

  const handleClick = (speciality) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    navigate(`/dentists/${encodeURIComponent(speciality)}`);
  };

  return (
    <section
      id="specialities"
      className="my-16 text-center px-4 sm:px-6 lg:px-10"
    >
      <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
        Bizning mutaxassisliklarimiz
      </h2>
      <p className="text-secondary max-w-3xl mx-auto mb-10 text-sm sm:text-base">
        Zamonaviy texnologiyalar va do'stona muhit bilan eng yaxshi yordamni
        taqdim etadigan tajribali stomatologlarimizning keng doiradagi
        stomatologiya mutaxassisliklarini kashf eting.
      </p>
      <ul className="max-w-[1200px] mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-[10px] justify-center justify-items-center">
        {specialityData.map((item, index) => (
          <li
            key={index}
            className="bg-white w-[9rem] h-[11rem] sm:w-[10rem] sm:h-[12rem] md:w-[11rem] md:h-[13rem]
                       border border-gray-200 rounded-[14px] shadow-md hover:shadow-xl transition-all duration-300
                       hover:-translate-y-1 flex-shrink-0 box-border flex items-center justify-center overflow-hidden"
          >
            <button
              onClick={() => handleClick(item.speciality)}
              className="flex flex-col items-center justify-center w-full h-full p-3 hover:text-thirdary transition-colors"
            >
              <img
                src={item.image}
                alt={item.speciality}
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-2 transform transition-transform duration-300 hover:scale-110"
              />
              <h3 className="font-semibold text-sm sm:text-base text-thirdary text-center leading-tight px-1">
                {item.speciality}
              </h3>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Specialities;
