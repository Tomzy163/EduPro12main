import express from "express";
import { getDashboardSummary, getMySchool, updateMySchool } from "../controllers/schoolController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import { requirePlanFeature, requireSchoolAccess } from "../middleware/subscriptionMiddleware.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const logoPath = "uploads/logos";
if (!fs.existsSync(logoPath)) fs.mkdirSync(logoPath, { recursive: true });

const logoStorage = multer.diskStorage({
  destination(req, file, cb) { cb(null, logoPath); },
  filename(req, file, cb) { cb(null, `logo-${Date.now()}${path.extname(file.originalname)}`); },
});
const logoUpload = multer({
  storage: logoStorage,
  fileFilter: (req, file, cb) => {
    const ok = /jpg|jpeg|png|svg|webp/.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error("Only image files allowed for logo"), ok);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = express.Router();
router.use(protect);

router.get("/", getMySchool);
router.put("/", authorize("admin"), logoUpload.single("logo"), updateMySchool);
router.get("/dashboard-summary", authorize("admin"), requireSchoolAccess, requirePlanFeature("reporting_workflow"), getDashboardSummary);

export default router;
