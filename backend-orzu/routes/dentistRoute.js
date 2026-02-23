import express from "express";
import authDentist from "../middlewares/authDentist.js";
import {
  uploadDentistAvatar,
  uploadXrays,
  uploadPatientAvatar,
} from "../middlewares/multer.js";
import { loginLimiter } from "../middlewares/security.js";

import {
  dentistList,
  dentistLogin,
  dentistProfile,
  dentistChangePassword,
  updateDentistProfile,
  dentistAppointments,
  checkoutVisit,
  getDentistNotifications,
  markDentistNotificationRead,
  dentistStartAppointment,
  dentistPatients,
  dentistPatientHistory,
  dentistEarningsOverview,
  payAppointmentDebt,
  dentistDashboardStats,
  dentistCreatePatient
} from "../controllers/dentistController.js";

import {
  dentistGetMyWorkStatus,
  dentistFinishCurrent,
  dentistAssignWalkIn,
  dentistLookupPatient,
} from "../controllers/liveStatusController.js";


const dentistRouter = express.Router();

dentistRouter.get("/list", dentistList);
dentistRouter.post("/login", loginLimiter, dentistLogin);

dentistRouter.get("/profile", authDentist, dentistProfile);
dentistRouter.post(
  "/profile",
  authDentist,
  uploadDentistAvatar.single("image"),
  updateDentistProfile,
);
dentistRouter.post("/change-password", authDentist, dentistChangePassword);
dentistRouter.put("/change-password", authDentist, dentistChangePassword);

dentistRouter.get("/appointments", authDentist, dentistAppointments);
dentistRouter.post("/visit/start", authDentist, dentistStartAppointment);

dentistRouter.get("/patients", authDentist, dentistPatients);
dentistRouter.get(
  "/patient-history/:userId",
  authDentist,
  dentistPatientHistory,
);
dentistRouter.post(
  "/patients/create",
  authDentist,
  uploadPatientAvatar.single("image"),
  dentistCreatePatient,
);

dentistRouter.get("/earnings-overview", authDentist, dentistEarningsOverview);
dentistRouter.post("/pay-debt", authDentist, payAppointmentDebt);

dentistRouter.get("/dashboard-stats", authDentist, dentistDashboardStats);

dentistRouter.post("/checkout", authDentist, uploadXrays, checkoutVisit);

dentistRouter.post(
  "/checkout/:id",
  authDentist,
  uploadXrays,
  (req, _res, next) => {
    if (!req.body?.appointmentId) req.body.appointmentId = req.params.id;
    next();
  },
  checkoutVisit,
);

dentistRouter.get("/notifications", authDentist, getDentistNotifications);
dentistRouter.post(
  "/notifications/read/:id",
  authDentist,
  markDentistNotificationRead,
);
dentistRouter.get("/patients/lookup", authDentist, dentistLookupPatient);
dentistRouter.post("/walkin/assign", authDentist, dentistAssignWalkIn);

dentistRouter.get("/work-status", authDentist, dentistGetMyWorkStatus);
dentistRouter.post("/visit/finish", authDentist, dentistFinishCurrent);

export default dentistRouter;
