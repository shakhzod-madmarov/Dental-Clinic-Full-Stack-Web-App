import express from "express";
import { getPublicQueueSnapshot } from "../controllers/publicQueueController.js";

const router = express.Router();

router.get("/queue", getPublicQueueSnapshot);

export default router;
