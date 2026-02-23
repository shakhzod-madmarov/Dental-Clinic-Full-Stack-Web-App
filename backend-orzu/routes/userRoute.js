import express from "express";
import {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  getMyTreatments,
  getAvailability,
} from "../controllers/userContreller.js";
import { claimAccountByIdAndDob } from "../controllers/userClaimController.js";

import authUser from "../middlewares/authUser.js";
import { uploadPatientAvatar } from "../middlewares/multer.js";
import { loginLimiter } from "../middlewares/security.js";

const userRouter = express.Router();

userRouter.post("/register", uploadPatientAvatar.single("image"), registerUser);

userRouter.post("/login",loginLimiter, loginUser);

userRouter.get("/profile", authUser, getUserProfile);
userRouter.post(
  "/profile",
  authUser,
  uploadPatientAvatar.single("image"),
  updateUserProfile,
);

userRouter.post("/book-appointment", authUser, bookAppointment);
userRouter.get("/my-appointments", authUser, getMyAppointments);
userRouter.post("/cancel-appointment/:id", authUser, cancelAppointment);

userRouter.get("/my-treatments", authUser, getMyTreatments);

userRouter.get("/availability", getAvailability);

userRouter.post("/claim/by-id-dob", claimAccountByIdAndDob);

export default userRouter;
