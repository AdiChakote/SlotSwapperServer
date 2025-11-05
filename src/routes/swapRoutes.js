import express from "express";
import {
  getSwappableSlots,
  createSwapRequest,
  respondSwap,
  getAllSwapRequests,
} from "../controllers/swapController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes protected
router.use(authMiddleware);

router.get("/swappable-slots", getSwappableSlots);
router.get("/all", getAllSwapRequests);
router.post("/swap-request", createSwapRequest);
router.post("/swap-response/:requestId", respondSwap);

export default router;
