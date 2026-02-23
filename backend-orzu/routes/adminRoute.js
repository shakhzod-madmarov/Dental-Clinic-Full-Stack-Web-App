import express from "express";
import authAdmin from "../middlewares/authAdmin.js";
import {
  uploadDentistAvatar,
  uploadPatientAvatar,
} from "../middlewares/multer.js";
import { loginLimiter } from "../middlewares/security.js";


import {
  loginAdmin,
  addDentist,
  allDentists,
  changeDentistAvailability,
  adminGetAllAppointments,
  pendingTreatments,
  paymentRequests,
  confirmTreatmentPayment,
  getAdminStats,
  getInvoice,
  notifyPatient,
  debtReportByPatient,
  adminPatientsList,
  adminPatientDetails,
  adminCreatePatient,
  adminDentistDetails,
  adminUpdateDentist,
  adminConfirmArrival,
} from "../controllers/adminController.js";


import {
  adminAssignWalkIn,
  adminGetDentistsLiveStatus,
  adminLookupPatient,
} from "../controllers/liveStatusController.js";

const adminRouter = express.Router();

adminRouter.post("/login", loginLimiter, loginAdmin);

adminRouter.get("/dentists/live-status", authAdmin, adminGetDentistsLiveStatus);
adminRouter.post("/walkin/assign", authAdmin, adminAssignWalkIn);
adminRouter.get("/patients/lookup", authAdmin, adminLookupPatient);

adminRouter.post(
  "/add-dentist",
  authAdmin,
  uploadDentistAvatar.single("image"),
  addDentist,
);
adminRouter.get("/all-dentists", authAdmin, allDentists);
adminRouter.post("/change-availability", authAdmin, changeDentistAvailability);
adminRouter.get("/dentists/:id", authAdmin, adminDentistDetails);
adminRouter.post(
  "/dentists/:id",
  authAdmin,
  uploadDentistAvatar.single("image"),
  adminUpdateDentist,
);

adminRouter.put(
  "/dentists/:id",
  authAdmin,
  uploadDentistAvatar.single("image"),
  adminUpdateDentist,
);

adminRouter.get("/appointments", authAdmin, adminGetAllAppointments);
adminRouter.get(
  "/appointments/pending-treatments",
  authAdmin,
  pendingTreatments,
);
adminRouter.post(
  "/appointments/confirm-arrival",
  authAdmin,
  adminConfirmArrival,
);
adminRouter.get("/appointments/payment-requests", authAdmin, paymentRequests);
adminRouter.post(
  "/confirm-treatment-payment/:id",
  authAdmin,
  confirmTreatmentPayment,
);

adminRouter.get("/payment-requests", authAdmin, paymentRequests);
adminRouter.get("/pending-treatments", authAdmin, pendingTreatments);

adminRouter.get("/stats", authAdmin, getAdminStats);
adminRouter.get("/invoice/:id", authAdmin, getInvoice);

adminRouter.get("/debts/by-patient/:id", authAdmin, debtReportByPatient);

adminRouter.post("/notify/:id", authAdmin, notifyPatient);

adminRouter.get("/patients", authAdmin, adminPatientsList);
adminRouter.get("/patients/:id", authAdmin, adminPatientDetails);
adminRouter.post(
  "/patients/create",
  authAdmin,
  uploadPatientAvatar.single("image"),
  adminCreatePatient,
);

export default adminRouter;
