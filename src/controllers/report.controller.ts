import type { Response } from "express";
import { Report } from "../models/Report.js";
import { Patient } from "../models/Patient.js";
import { generateReportId, generateSNo } from "../utils/idGenerator.js";
import { sendSuccess, sendError, sendPaginated } from "../utils/response.js";
import type { AuthRequest } from "../types/index.js";

// ─── GET /reports ─────────────────────────────────────────────────────────────
export async function getReports(req: AuthRequest, res: Response): Promise<void> {
  const page      = Math.max(parseInt(req.query.page as string ?? "1"), 1);
  const limit     = Math.min(parseInt(req.query.limit as string ?? "20"), 100);
  const skip      = (page - 1) * limit;
  const status    = req.query.status as string;
  const patientId = req.query.patientId as string;

  const filter: Record<string, unknown> = {};
  if (status && status !== "all") filter.status = status;
  if (patientId) {
    const patient = await Patient.findOne({ patientId }).select("_id");
    if (patient) filter.patientId = patient._id;
  }

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate("patientId", "name empId company patientId")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Report.countDocuments(filter),
  ]);

  sendPaginated(res, reports, {
    total, page, limit, pages: Math.ceil(total / limit),
  });
}

// ─── GET /reports/:id ─────────────────────────────────────────────────────────
export async function getReport(req: AuthRequest, res: Response): Promise<void> {
  const report = await Report.findOne({ reportId: req.params.id })
    .populate("patientId", "name empId company designation patientId bloodGroup")
    .lean();
  if (!report) { sendError(res, "Report not found", 404); return; }
  sendSuccess(res, { report });
}

// ─── POST /reports ────────────────────────────────────────────────────────────
export async function createReport(req: AuthRequest, res: Response): Promise<void> {
  // Verify patient exists
  const patient = await Patient.findById(req.body.patientId);
  if (!patient) { sendError(res, "Patient not found", 404); return; }

  const [reportId, sNo] = await Promise.all([
    generateReportId(),
    generateSNo(),
  ]);

  const report = await Report.create({
    ...req.body,
    reportId,
    sNo,
    createdBy: req.user!.userId,
  });

  // Return with patient populated
  const populated = await report.populate("patientId", "name empId company patientId");
  sendSuccess(res, { report: populated }, "Report created", 201);
}

// ─── PUT /reports/:id ─────────────────────────────────────────────────────────
// Creates a new report entry (keeps old one immutable) — full audit history
export async function updateReport(req: AuthRequest, res: Response): Promise<void> {
  const existing = await Report.findOne({ reportId: req.params.id });
  if (!existing) { sendError(res, "Report not found", 404); return; }

  const [reportId, sNo] = await Promise.all([
    generateReportId(),
    generateSNo(),
  ]);

  // New report entry, linked to same patient, new IDs
  const updated = await Report.create({
    ...existing.toObject(),
    ...req.body,
    _id:       undefined,
    reportId,
    sNo,
    createdBy: req.user!.userId,
    updatedBy: req.user!.userId,
    createdAt: undefined,
    updatedAt: undefined,
  });

  sendSuccess(res, { report: updated }, "Report updated — new version created");
}

// ─── PATCH /reports/:id/status ────────────────────────────────────────────────
export async function updateReportStatus(req: AuthRequest, res: Response): Promise<void> {
  const { status } = req.body as { status: string };
  const valid = ["draft", "submitted", "certified"];
  if (!valid.includes(status)) {
    sendError(res, "Invalid status value", 400);
    return;
  }

  const report = await Report.findOneAndUpdate(
    { reportId: req.params.id },
    { $set: { status, updatedBy: req.user!.userId } },
    { new: true }
  );
  if (!report) { sendError(res, "Report not found", 404); return; }
  sendSuccess(res, { report }, "Status updated");
}
