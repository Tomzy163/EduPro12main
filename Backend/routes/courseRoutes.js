import express from "express";
import {
  createCourse,
  getCourses,
  assignStudent,
  assignTeacher,
  removeStudentFromCourse,
  removeTeacherFromCourse,
  deleteCourse,
} from "../controllers/courseController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import { requirePlanFeature, requireSchoolAccess } from "../middleware/subscriptionMiddleware.js";

const router = express.Router();

router.use(protect, requireSchoolAccess);
router.use(requirePlanFeature("course_setup"));

router.post("/", authorize("admin"), createCourse);
router.get("/", getCourses);
router.post("/assign-student", authorize("admin"), assignStudent);
router.post("/assign-teacher", authorize("admin"), assignTeacher);
router.delete("/:courseId/students/:studentId", authorize("admin"), removeStudentFromCourse);
router.delete("/:courseId/teacher", authorize("admin"), removeTeacherFromCourse);
router.delete("/:id", authorize("admin"), deleteCourse);

export default router;
