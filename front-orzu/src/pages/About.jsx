import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { assets, specialityData } from "../assets/assets";

const About = () => {
  const carouselRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;

    const speed = 0.6;
    let rafId;
    let running = true;

    const step = () => {
      if (!running) return;
      if (!paused) {
        el.scrollLeft += speed;
        const half = el.scrollWidth / 2;
        if (el.scrollLeft >= half) el.scrollLeft -= half;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    const pause = () => setPaused(true);
    const resume = () => setPaused(false);

    el.addEventListener("mouseenter", pause);
    el.addEventListener("mouseleave", resume);
    el.addEventListener("touchstart", pause);
    el.addEventListener("touchend", resume);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      el.removeEventListener("mouseenter", pause);
      el.removeEventListener("mouseleave", resume);
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("touchend", resume);
    };
  }, [paused]);

  const items = [...specialityData, ...specialityData];

  const handleNavigate = (speciality) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    navigate(`/dentists/${encodeURIComponent(speciality)}`);
  };

  const onKeyActivate = (e, speciality) => {
    if (e.key === "Enter" || e.key === " ") {
      handleNavigate(speciality);
    }
  };

  return (
    <>
      <header
        role="banner"
        aria-label="Orzu Stoma banner"
        className="w-screen left-1/2 -translate-x-1/2 relative"
        style={{
          backgroundImage: `url(${assets.header_img})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-thirdary/80 to-secondary/60" />
        <div className="relative max-w-7xl mx-auto px-6 py-20 sm:py-28 lg:py-32">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="text-white">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight">
                Orzu Stoma — Sog‘lom tabassum, ishonchli g‘amxo‘rlik
              </h1>
              <p className="mt-4 text-sm sm:text-base max-w-xl">
                Biz zamonaviy usullar, malakali stomatologlar va bemor markazli
                yondashuv orqali har bir tashrifni qulay va samarali qilamiz.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/dentists"
                  className="inline-block bg-white text-thirdary px-5 py-3 rounded-lg font-semibold shadow hover:opacity-95 transition"
                >
                  Stomatologlarimizni ko‘ring
                </Link>
                <Link
                  to="/contact"
                  className="inline-block bg-transparent text-white border border-white/30 px-5 py-3 rounded-lg hover:bg-white/10 transition"
                >
                  Aloqa
                </Link>
              </div>
            </div>
            <aside className="hidden md:block" aria-hidden="false">
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-xl border border-white/10 text-white max-w-md">
                <h3 className="font-semibold text-lg">Bizning prinsiplar</h3>
                <ul className="mt-4 space-y-3 text-sm">
                  <li> Bemor xavfsizligi va qulayligi</li>
                  <li> Zamonaviy diagnostika va uskunalar</li>
                  <li> Moliyaviy shaffoflik va ma’lumot berish</li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </header>
      <main>
        <section className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <article>
              <h2 className="text-2xl font-bold text-primary">
                Bizning missiyamiz
              </h2>
              <p className="mt-3 text-gray-600">
                Har bir bemorga individual yondashuv va zamonaviy stomatologik
                xizmatlar orqali sog‘lom, chiroyli tabassumni tiklash.
              </p>
            </article>
            <article>
              <h2 className="text-2xl font-bold text-primary">
                Bizning ko‘zlangan maqsad
              </h2>
              <p className="mt-3 text-gray-600">
                Mahalliy va mintaqaviy darajada ishonchli klinika bo‘lish,
                shuningdek bemorlar uchun eng qulay, sifatli davolash
                xizmatlarini taqdim etish.
              </p>
            </article>
          </div>
        </section>
        <section className="relative bg-gray-50 py-12 overflow-hidden">
          <div className="max-w-7xl mx-auto px-6 relative z-0">
            <h2 className="text-2xl font-bold text-primary mb-8">
              Bizning yo‘nalishlar
            </h2>
            <ul
              ref={carouselRef}
              className="flex overflow-x-auto gap-6 py-3 cursor-grab active:cursor-grabbing no-scrollbar"
              style={{
                msOverflowStyle: "none",
                scrollbarWidth: "none",
                WebkitOverflowScrolling: "touch",
              }}
            >
              {items.map((item, index) => (
                <li
                  key={`${item.speciality}-${index}`}
                  className="flex-shrink-0 w-[12rem] sm:w-[13rem] md:w-[14rem] lg:w-[15rem] h-[12.5rem] cursor-pointer"
                  onClick={() => handleNavigate(item.speciality)}
                  onKeyDown={(e) => onKeyActivate(e, item.speciality)}
                  tabIndex={0}
                  role="button"
                  aria-label={`Ko'rish: ${item.speciality}`}
                >
                  <div className="bg-white p-4 rounded-xl shadow-sm hover:shadow-md transition text-center flex flex-col items-center justify-center border border-gray-100 h-full w-full">
                    <img
                      src={item.image}
                      alt={item.speciality}
                      className="w-20 h-20 object-contain rounded-full border border-gray-200 bg-white/50 mb-3"
                    />
                    <span className="text-sm font-semibold leading-tight px-2 text-center">
                      {item.speciality}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="bg-gradient-to-r from-white to-gray-50 border-t border-gray-100 py-10">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex flex-col gap-3">
              <h3 className="text-xl font-bold">Nima uchun biz?</h3>
              <p className="text-gray-600">
                Sifat, tajriba va bemorlar bilan ishonchli munosabat — bu
                bizning asosiy tamoyillarimiz.
              </p>
              <Link
                to="/contact"
                className="mt-4 inline-block bg-primary text-white text-center px-6 py-3 rounded-lg shadow hover:bg-secondary transition"
              >
                Biz bilan bog‘lanish
              </Link>
            </div>
            <div className="flex justify-around md:col-span-2">
              <article className="text-center">
                <span className="text-3xl font-bold text-primary">+5</span>
                <p className="text-sm text-gray-500">Yillik tajriba</p>
              </article>
              <article className="text-center">
                <span className="text-3xl font-bold text-primary">250+</span>
                <p className="text-sm text-gray-500">Mamnun mijozlar</p>
              </article>
              <article className="text-center">
                <span className="text-3xl font-bold text-primary">20+</span>
                <p className="text-sm text-gray-500">Malakali xodimlar</p>
              </article>
            </div>
          </div>
        </section>
        <section className="max-w-7xl mx-auto px-6 py-12">
          <div className="bg-gradient-to-r from-thirdary to-secondary text-white rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h4 className="text-xl font-bold">Vaqtni bron qiling</h4>
              <p className="mt-1 text-sm opacity-90">
                Onlayn tizim orqali oson va tez bron — bemorlarimiz uchun qulay.
              </p>
            </div>
            <div>
              <Link
                to="/dentists"
                className="inline-block bg-white text-thirdary px-6 py-3 rounded-md font-semibold shadow hover:opacity-95 transition"
              >
                Hoziroq Uchrashuv belgilash
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
};

export default About;
