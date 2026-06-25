import type { Response } from "express";
import { Patient } from "../models/Patient.js";
import { Report } from "../models/Report.js";
import { generatePatientId } from "../utils/idGenerator.js";
import { sendSuccess, sendError, sendPaginated } from "../utils/response.js";
import type { AuthRequest } from "../types/index.js";

// ─── GET /patients ────────────────────────────────────────────────────────────
export async function getPatients(req: AuthRequest, res: Response): Promise<void> {
  const page  = Math.max(parseInt(req.query.page as string ?? "1"), 1);
  const limit = Math.min(parseInt(req.query.limit as string ?? "20"), 100);
  const skip  = (page - 1) * limit;
  const q     = req.query.search as string;

  const filter = q
    ? { $text: { $search: q } }
    : {};

  const [patients, total] = await Promise.all([
    Patient.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).lean(),
    Patient.countDocuments(filter),
  ]);

  sendPaginated(res, patients, {
    total, page, limit, pages: Math.ceil(total / limit),
  });
}

// ─── GET /patients/:id ────────────────────────────────────────────────────────
export async function getPatient(req: AuthRequest, res: Response): Promise<void> {
  const patient = await Patient.findOne({ patientId: req.params.id }).lean();
  if (!patient) { sendError(res, "Patient not found", 404); return; }

  // Attach report count
  const reportCount = await Report.countDocuments({ patientId: patient._id });
  sendSuccess(res, { ...patient, reportCount });
}

// ─── POST /patients ───────────────────────────────────────────────────────────
export async function createPatient(req: AuthRequest, res: Response): Promise<void> {
  const patientId = await generatePatientId();
  const patient   = await Patient.create({
    ...req.body,
    patientId,
    createdBy: req.user!.userId,
  });
  sendSuccess(res, { patient }, "Patient created", 201);
}

// ─── PUT /patients/:id ────────────────────────────────────────────────────────
export async function updatePatient(req: AuthRequest, res: Response): Promise<void> {
  const patient = await Patient.findOneAndUpdate(
    { patientId: req.params.id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!patient) { sendError(res, "Patient not found", 404); return; }
  sendSuccess(res, { patient }, "Patient updated");
}

// ─── GET /patients/:id/reports ────────────────────────────────────────────────
export async function getPatientReports(req: AuthRequest, res: Response): Promise<void> {
  const patient = await Patient.findOne({ patientId: req.params.id });
  if (!patient) { sendError(res, "Patient not found", 404); return; }

  const reports = await Report.find({ patientId: patient._id })
    .sort({ createdAt: -1 })
    .lean();

  sendSuccess(res, { reports, count: reports.length });
}
