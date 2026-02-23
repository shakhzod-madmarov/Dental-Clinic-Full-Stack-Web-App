import { Route, Routes, useLocation } from "react-router-dom";

import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import MyAppointments from "./pages/MyAppointments";
import Dentists from "./pages/Dentists";
import Login from "./pages/Login";
import MyProfile from "./pages/MyProfile";
import Appointment from "./pages/Appointment";
import Footer from "./components/Footer";
import Nav from "./components/Nav";
import MyTreatments from "./pages/MyTreatments";
import QueueDisplay from "./pages/QueueDisplay";

import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const App = () => {
  const loc = useLocation();
  const isQueue = loc.pathname === "/queue-display";

  if (isQueue) {
    return (
      <>
        <ToastContainer />
        <Routes>
          <Route path="/queue-display" element={<QueueDisplay />} />
        </Routes>
      </>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <ToastContainer />
      <div className="mx-4 sm:mx-[10%]">
        <Nav />
      </div>
      <div className="flex-grow mx-4 sm:mx-[10%]">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/myappointments" element={<MyAppointments />} />
          <Route path="/dentists" element={<Dentists />} />
          <Route path="/dentists/:speciality" element={<Dentists />} />
          <Route path="/login" element={<Login />} />
          <Route path="/myprofile" element={<MyProfile />} />
          <Route path="/appointment/:dentistId" element={<Appointment />} />
          <Route path="/my-treatments" element={<MyTreatments />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
};

export default App;
