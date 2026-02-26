import { assets } from "../assets/assets";
import { NavLink } from "react-router-dom";
import { useState, useEffect, useContext } from "react";
import { AppContext } from "../context/AppContext";
import profilePic from "../assets/profile_pic.png";

const Nav = () => {
  const { token, setToken, userData } = useContext(AppContext);
  const [showMenu, setShowMenu] = useState(false);

  const logout = () => {
    setToken(false);
    localStorage.removeItem("token");
  };

  const navItems = [
    { name: "Bosh sahifa", path: "/" },
    { name: "Stomatologlar", path: "/dentists" },
    { name: "Biz haqimizda", path: "/about" },
    { name: "Aloqa", path: "/contact" },
  ];

  useEffect(() => {
    document.body.style.overflow = showMenu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showMenu]);

  return (
    <nav className="relative z-50">
      <div className="mx-4 sm:mx-[10%] flex items-center justify-between py-4 border-b border-b-gray-300">
        <NavLink to="/" className="flex items-center">
          <img
            className="w-20 cursor-pointer"
            src={assets.logo}
            alt="logo orzu stoma denta"
          />
        </NavLink>
        <ul className="hidden lg:flex items-center gap-6 font-medium">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `rounded-[20px] px-3 py-1 transition ${
                    isActive
                      ? "border-2 border-thirdary text-thirdary"
                      : "border border-transparent text-primary hover:border-thirdary"
                  }`
                }
              >
                {item.name}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="hidden md:flex items-center gap-2">
          {token ? (
            <div className="relative group">
              <button
                className="flex items-center gap-2"
                aria-haspopup="true"
                aria-expanded="false"
              >
                <img
                  src={
                    userData?.image
                      ? String(userData.image).startsWith("blob:")
                        ? userData.image
                        : `${import.meta.env.VITE_BACKEND_URL}${userData.image}`
                      : profilePic
                  }
                  alt="Akkaunt rasmi"
                  className="w-8 h-8 rounded-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = profilePic;
                  }}
                />
              </button>
              <ul className="absolute top-10 right-0 w-44 bg-white border border-gray-300 rounded-md shadow-md py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <NavLink to="/myprofile">
                  <li className="px-3 py-2 hover:bg-gray-100">
                    Mening akkauntim
                  </li>
                </NavLink>
                <NavLink to="/myappointments">
                  <li className="px-3 py-2 hover:bg-gray-100">
                    Uchrashuvlarim
                  </li>
                </NavLink>
                <NavLink to="/my-treatments">
                  <li className="px-3 py-2 hover:bg-gray-100">
                    Davolash tarixi
                  </li>
                </NavLink>
                <li
                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={logout}
                >
                  Akkauntdan chiqish
                </li>
              </ul>
            </div>
          ) : (
            <NavLink to="/login">
              <button className="bg-primary text-white px-4 py-2 rounded-md hover:bg-secondary transition">
                Akkauntga kirish
              </button>
            </NavLink>
          )}
        </div>
        <button
          className="md:hidden inline-flex items-center justify-center p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-thirdary"
          onClick={() => setShowMenu(true)}
          aria-label="Open menu"
          aria-expanded={showMenu}
        >
          <svg className="w-7 h-7 text-primary" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 6h18M3 12h18M3 18h18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity ${
          showMenu
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setShowMenu(false)}
        aria-hidden={!showMenu}
      />
      <aside
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-[360px] bg-white shadow-xl transform transition-transform duration-300 ${
          showMenu ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden={!showMenu}
        tabIndex={showMenu ? 0 : -1}
      >
        {showMenu && (
          <>
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <NavLink to="/" onClick={() => setShowMenu(false)}>
                <img
                  className="w-28"
                  src={assets.logo}
                  alt="Orzu Stoma Denta"
                />
              </NavLink>
              <button
                className="p-2 rounded-md focus:outline-none"
                onClick={() => setShowMenu(false)}
                aria-label="Close menu"
              >
                <svg
                  className="w-6 h-6 text-gray-700"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    d="M6 6l12 12M6 18L18 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <nav className="p-4">
              <ul className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={() => setShowMenu(false)}
                      className={({ isActive }) =>
                        `block w-full text-left rounded-lg px-4 py-3 text-lg transition ${
                          isActive
                            ? "bg-thirdary text-white"
                            : "text-gray-700 hover:bg-gray-100"
                        }`
                      }
                    >
                      {item.name}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t border-gray-100 pt-4">
                {token ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3 px-2">
                      <img
                        className="w-12 h-12 rounded-full object-cover"
                        src={
                          userData?.image
                            ? String(userData.image).startsWith("blob:")
                              ? userData.image
                              : `${import.meta.env.VITE_BACKEND_URL}${userData.image}`
                            : profilePic
                        }
                        alt="Akkaunt rasmi"
                        onError={(e) => {
                          e.currentTarget.src = profilePic;
                        }}
                      />
                    </div>
                    <NavLink
                      to="/myprofile"
                      onClick={() => setShowMenu(false)}
                      className="block px-4 py-2 hover:bg-gray-100 rounded-md"
                    >
                      Mening akkauntim
                    </NavLink>
                    <NavLink
                      to="/myappointments"
                      onClick={() => setShowMenu(false)}
                      className="block px-4 py-2 hover:bg-gray-100 rounded-md"
                    >
                      Uchrashuvlarim
                    </NavLink>
                    <NavLink
                      to="/my-treatments"
                      onClick={() => setShowMenu(false)}
                      className="block px-4 py-2 hover:bg-gray-100 rounded-md"
                    >
                      Davolash tarixi
                    </NavLink>

                    <button
                      onClick={() => {
                        logout();
                        setShowMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded-md"
                    >
                      Akkauntdan chiqish
                    </button>
                  </div>
                ) : (
                  <NavLink
                    to="/login"
                    onClick={() => setShowMenu(false)}
                    className="block"
                  >
                    <button className="w-full bg-primary text-white px-4 py-3 rounded-md">
                      Akkauntga kirish
                    </button>
                  </NavLink>
                )}
              </div>
            </nav>
          </>
        )}
      </aside>
    </nav>
  );
};

export default Nav;
