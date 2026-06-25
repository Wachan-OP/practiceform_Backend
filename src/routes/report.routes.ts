import { Router } from "express";
import {
  getReports, getReport,
  createReport, updateReport, updateReportStatus,
} from "../controllers/report.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createReportSchema, updateReportSchema } from "../validators/report.validator.js";

const router = Router();

router.use(authenticate);

router.get( "/",        getReports);
router.post("/",        validate(createReportSchema), createReport);
router.get( "/:id",     getReport);
router.put( "/:id",     validate(updateReportSchema), updateReport);
router.patch("/:id/status",                           updateReportStatus);

export default router;
