import express from "express";
import { getPublicQueueSnapshot } from "../controllers/publicQueueController.js";
import { postContactMessage } from "../controllers/contactController.js";

const router = express.Router();

router.get("/queue", getPublicQueueSnapshot);
router.post("/contact", postContactMessage);

export default router;
