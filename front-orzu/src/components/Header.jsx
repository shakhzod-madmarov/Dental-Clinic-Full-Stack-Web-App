import { assets } from "../assets/assets";

const Header = () => {
  return (
    <header
      className="relative left-1/2 right-1/2 -mx-[50vw] w-screen h-[92vh] bg-cover bg-no-repeat text-white overflow-hidden"
      style={{ backgroundImage: `url(${assets.header_img})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-black/70"></div>
      <div className="relative flex flex-col items-center justify-center text-center h-full px-6 md:px-10">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 drop-shadow-lg">
          <span className="text-thirdary">Orzu Stoma Dentaga</span> Xush Kelibsiz
        </h1>
        <p className="text-gray-200 text-base sm:text-lg md:text-xl mb-8 max-w-2xl leading-relaxed">
          Sizning tabassumingiz eng yaxshi g'amxo'rlikka loyiq. Orzu Stoma Dentada biz
          har bir tashrifni ijobiy tajribaga aylantirish uchun professionallik,
          qulaylik va eng so'nggi stomatologik texnologiyalarni birlashtiramiz.
        </p>
        <a
          href="#specialities"
          className="inline-block bg-thirdary text-white px-8 py-3 rounded-[12px] text-lg font-semibold hover:bg-secondary transition-all shadow-xl"
        >
          Uchrashuvga yozilish
        </a>
      </div>
    </header>
  );
};

export default Header;
