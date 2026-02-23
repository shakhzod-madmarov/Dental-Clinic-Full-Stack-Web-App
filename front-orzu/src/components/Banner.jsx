import { useNavigate } from "react-router-dom";

const Banner = () => {
  const navigate = useNavigate();

  return (
    <section className="relative bg-gradient-to-r from-thirdary to-secondary text-center m-4 sm:m-8 p-10 sm:p-16 px-6 rounded-[20px] shadow-lg overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/symphony.png')] opacity-10"></div>
      <div className="relative z-10 max-w-3xl mx-auto text-white">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 leading-tight">
          Hisobingizni(Profil) yarating va Uchrashuvni belgilang
        </h2>
        <p className="text-gray-200 text-sm sm:text-base md:text-lg mb-8 leading-relaxed px-2">
          Xavfsiz onlayn bron qilish tizimimiz orqali keyingi tashrifingizni tez
          va qulay tarzda rejalashtiring. Uchrashuvlaringiz va profilingizni
          bitta joyda boshqaring.
        </p>
        <button
          onClick={() => navigate("/login")}
          className="bg-white text-thirdary font-semibold text-base sm:text-lg px-6 sm:px-8 py-3 rounded-[12px] shadow-md transition-all duration-300 hover:bg-thirdary hover:text-white hover:shadow-[0_0_15px_#55318c] active:scale-95"
        >
          Hisob(Profil) Yaratish
        </button>
      </div>
    </section>
  );
};

export default Banner;
