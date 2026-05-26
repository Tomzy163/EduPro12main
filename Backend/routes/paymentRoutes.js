import express from "express";
import {
  createPayment,
  getPayments,
  getMyPayments,
  updatePaymentStatus,
  deletePayment,
  clearAllPayments,
  generateReceipt,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { requirePlanFeature, requireSchoolAccess } from "../middleware/subscriptionMiddleware.js";

const router = express.Router();
router.use(protect, requireSchoolAccess);

router.post("/", authorize("parent", "student"), upload.single("receipt"), createPayment);
router.get("/mine", authorize("parent", "student"), getMyPayments);
router.get("/", authorize("admin"), requirePlanFeature("high_volume_operations"), getPayments);
router.put("/:id/status", authorize("admin"), requirePlanFeature("high_volume_operations"), updatePaymentStatus);
router.delete("/clear-all", authorize("admin"), requirePlanFeature("high_volume_operations"), clearAllPayments);
router.delete("/:id", authorize("admin"), requirePlanFeature("high_volume_operations"), deletePayment);
router.get("/:id/receipt", generateReceipt);

export default router;
