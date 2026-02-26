import { useContext, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { AdminContext } from "../context/AdminContext";
import { DentistContext } from "../context/DentistContext";

const Navbar = () => {
  const { aToken, setAToken } = useContext(AdminContext);
  const { dToken, logoutDentist } = useContext(DentistContext);

  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const role = aToken ? "Admin" : dToken ? "Stomatolog" : null;

  const logout = () => {
    if (aToken) {
      setAToken("");
      localStorage.removeItem("aToken");
      navigate("/admin-login");
    } else if (dToken) {
      logoutDentist();
      navigate("/admin-login");
    }
  };

  const links = aToken
    ? [
        { to: "/admin-dashboard", label: "Boshqaruv" },
        { to: "/all-appointments", label: "Uchrashuvlar" },
        { to: "/treatments", label: "To‘lovlar" },
        { to: "/add-dentists", label: "Stomatolog qo‘shish" },
        { to: "/all-dentists", label: "Stomatologlar" },
        { to: "/admin-patients", label: "Bemorlar" },
      ]
    : [
        { to: "/dentist-dashboard", label: "Boshqaruv" },
        { to: "/dentist-appointments", label: "Uchrashuvlar" },
        { to: "/dentist-patients", label: "Bemorlar" },
        { to: "/dentist-profile", label: "Mening hisobim" },
      ];

  return (
    <header className="w-full bg-gradient-to-r from-primary to-secondary shadow-md sticky top-0 z-50">
      <nav className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-8 py-3">
        <div className="flex items-center gap-2">
          <img
            src={assets.logo}
            alt="Orzu Stoma Denta"
            className="w-10 h-10 object-contain"
          />
          <span className="hidden sm:inline text-white font-semibold text-sm">
            {role} panel
          </span>
        </div>
        <ul className="hidden md:flex items-center gap-3">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                className={({ isActive }) =>
                  `block px-4 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-white text-primary"
                      : "text-white hover:bg-white/10"
                  }`
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3">
          <p className="text-white text-xs sm:text-sm font-medium bg-white/20 px-3 py-1 rounded-full">
            {role}
          </p>
          <button
            onClick={logout}
            className="hidden md:inline-block bg-white text-primary font-semibold text-xs sm:text-sm px-4 py-1.5 rounded-md shadow hover:bg-grayLight"
          >
            Chiqish
          </button>
          <button
            onClick={() => setMenuOpen((p) => !p)}
            className="md:hidden bg-white text-primary p-2 rounded-md shadow"
            aria-label="Menu"
          >
            ☰
          </button>
        </div>
      </nav>
      {menuOpen && (
        <section className="md:hidden bg-white shadow-lg border-t border-gray-100">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-2">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block w-full px-4 py-2 rounded-md text-sm font-medium ${
                    isActive
                      ? "bg-primary text-white"
                      : "text-gray-700 hover:bg-gray-100"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <button
              onClick={() => {
                logout();
                setMenuOpen(false);
              }}
              className="mt-2 w-full bg-primary text-white px-4 py-2 rounded-md font-semibold text-sm"
            >
              Chiqish
            </button>
          </div>
        </section>
      )}
    </header>
  );
};

export default Navbar;
