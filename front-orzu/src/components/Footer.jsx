import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="relative left-1/2 -translate-x-1/2 w-screen bg-thirdary text-white pt-6 pb-8 px-4 sm:px-6 md:px-16 lg:px-24">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
        <div className="order-1">
          <h3 className="text-lg sm:text-xl font-semibold mb-3">
            Biz bilan bog‘lanish
          </h3>
          <div className="flex flex-col gap-3 text-gray-200">
            <div className="flex items-center flex-wrap gap-3">
              <a
                href="tel:+998952037070"
                className="font-medium text-sm sm:text-base hover:text-white underline-offset-2 hover:underline transition"
              >
                +998 (95) 203-70-70
              </a>
              <a
                href="https://t.me/+998952037070"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
                className="inline-flex items-center justify-center p-2 rounded-md bg-white/10 hover:bg-white/20 transition"
              >
                <svg
                  className="w-5 h-5 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M21 4L3 11.5l4 1.5 1.5 4L21 4z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <a
                href="https://wa.me/+998952037070"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="inline-flex items-center justify-center p-2 rounded-md bg-white/10 hover:bg-white/20 transition"
              >
                <svg
                  className="w-5 h-5 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M21 12A9 9 0 1 0 11.1 21L8 22l1.1-3.2A9 9 0 0 0 21 12z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M17 14c-.3-.1-1.8-.9-2-.9s-.4 0-.6.1c-.6.3-1.2.5-1.9.1-.6-.3-1.1-.9-1.4-1.5-.2-.5-.1-.8.2-1.1l.4-.4c.3-.3.4-.6.2-.9-.2-.3-.6-.6-1-.9-.4-.3-1-.6-1.5-.6-.5 0-.9.1-1.3.2"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>
            <div className="flex items-center flex-wrap gap-3">
              <a
                href="tel:+998552037070"
                className="font-medium text-sm sm:text-base hover:text-white underline-offset-2 hover:underline transition"
              >
                +998 (55) 203-70-70
              </a>
            </div>
            <div>
              <a
                href="mailto:orzustomadenta@gmail.com"
                className="text-sm sm:text-base hover:underline transition"
              >
                orzustomadenta@gmail.com
              </a>
            </div>
            <div className="text-sm text-gray-200">
              <p className="font-semibold">24 / 7 Ochiq</p>
            </div>
          </div>
        </div>
        <div className="order-3 sm:order-2">
          <h3 className="text-lg sm:text-xl font-semibold mb-3">
            Tezkor havolalar
          </h3>
          <ul className="space-y-2 text-gray-200">
            <li>
              <Link
                to="/"
                className="block py-1 text-sm sm:text-base hover:text-white transition-colors"
              >
                Bosh sahifa
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className="block py-1 text-sm sm:text-base hover:text-white transition-colors"
              >
                Biz haqimizda
              </Link>
            </li>
            <li>
              <Link
                to="/dentists"
                className="block py-1 text-sm sm:text-base hover:text-white transition-colors"
              >
                Stomatologlar
              </Link>
            </li>
            <li>
              <Link
                to="/contact"
                className="block py-1 text-sm sm:text-base hover:text-white transition-colors"
              >
                Aloqa
              </Link>
            </li>
            <li>
              <Link
                to="/login"
                className="block py-1 text-sm sm:text-base hover:text-white transition-colors"
              >
                Kirish / Ro‘yxatdan o‘tish
              </Link>
            </li>
          </ul>
        </div>
        <div className="order-2 sm:order-3">
          <h3 className="text-lg sm:text-xl font-semibold mb-3">
            Bizning manzil
          </h3>
          <div className="w-full h-40 sm:h-44 md:h-40 rounded-[12px] overflow-hidden shadow-md">
            <iframe
              title="Orzu Stoma Denta Location"
              src="https://yandex.ru/map-widget/v1/-/CLH6F2Pk"
              width="100%"
              height="100%"
              allowFullScreen
              loading="lazy"
            />
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-5 flex flex-col-reverse md:flex-row items-center justify-between gap-4">
        <div className="text-gray-200 text-sm text-center md:text-left">
          © {new Date().getFullYear()} MaDev. Barcha huquqlar himoyalangan.
        </div>
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-3">
          <a
            href="https://t.me/+998952037070"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram"
            className="inline-flex items-center p-3 rounded-md bg-white/10 hover:bg-white/20 transition"
          >
            <svg
              className="w-5 h-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M21 4L3 11.5l4 1.5 1.5 4L21 4z"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
          <a
            href="https://www.instagram.com/orzu_stoma_denta/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="inline-flex items-center p-3 rounded-md bg-white/10 hover:bg-white/20 transition"
          >
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none">
              <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="5"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <circle
                cx="12"
                cy="12"
                r="3"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
            </svg>
          </a>
          <a
            href="https://facebook.com/yourpage"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            className="inline-flex items-center p-3 rounded-md bg-white/10 hover:bg-white/20 transition"
          >
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none">
              <path
                d="M18 2h-3a3 3 0 0 0-3 3v3H9v3h3v7h3v-7h2.2l.8-3H15V5a1 1 0 0 1 1-1h2V2z"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
          <a
            href="https://wa.me/+998952037070"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            className="inline-flex items-center p-3 rounded-md bg-white/10 hover:bg-white/20 transition"
          >
            <svg
              className="w-5 h-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M21 12A9 9 0 1 0 11.1 21L8 22l1.1-3.2A9 9 0 0 0 21 12z"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M17 14c-.3-.1-1.8-.9-2-.9s-.4 0-.6.1c-.6.3-1.2.5-1.9.1-.6-.3-1.1-.9-1.4-1.5-.2-.5-.1-.8.2-1.1l.4-.4c.3-.3.4-.6.2-.9-.2-.3-.6-.6-1-.9-.4-.3-1-.6-1.5-.6-.5 0-.9.1-1.3.2"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
          <a
            href="https://linkedin.com/company/yourcompany"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="inline-flex items-center p-3 rounded-md bg-white/10 hover:bg-white/20 transition"
          >
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none">
              <rect
                x="2"
                y="3"
                width="20"
                height="18"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <path
                d="M6 9v8"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <circle cx="6" cy="6" r="1" fill="currentColor" />
              <path
                d="M10 13v4"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M10 10.5c0-.8 0-2 2-2s2 1.2 2 2V17"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
