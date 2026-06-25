import type { Response } from "express";
import { Report } from "../models/Report.js";
import { Patient } from "../models/Patient.js";
import { sendError } from "../utils/response.js";
import type { AuthRequest } from "../types/index.js";

/**
 * GET /export/excel?patientId=P-1001
 * Streams an Excel file with all reports for a patient.
 * Full implementation in Phase 2 (requires exceljs).
 */
export async function exportExcel(req: AuthRequest, res: Response): Promise<void> {
  const { patientId } = req.query as { patientId?: string };
  if (!patientId) { sendError(res, "patientId query param required", 400); return; }

  const patient = await Patient.findOne({ patientId });
  if (!patient) { sendError(res, "Patient not found", 404); return; }

  const reports = await Report.find({ patientId: patient._id })
    .sort({ createdAt: -1 })
    .lean();

  // ── Phase 2: build xlsx with exceljs ──────────────────────────────────────
  // const wb = new ExcelJS.Workbook();
  // const ws = wb.addWorksheet("Reports");
  // ... map reports to rows ...
  // res.setHeader("Content-Disposition", `attachment; filename="${patientId}-reports.xlsx"`);
  // await wb.xlsx.write(res);

  // Placeholder response until exceljs is wired
  res.status(200).json({
    success: true,
    message: "Excel export ready — connect exceljs in Phase 2",
    data:    { patientId, reportCount: reports.length },
  });
}

/**
 * GET /export/certificate/:reportId
 * Generates a PDF certificate matching the Navodaya Clinic template.
 * Full implementation in Phase 2 (requires pdfkit or puppeteer).
 */
export async function exportCertificate(req: AuthRequest, res: Response): Promise<void> {
  const report = await Report.findOne({ reportId: req.params.reportId })
    .populate("patientId")
    .lean();

  if (!report) { sendError(res, "Report not found", 404); return; }

  // ── Phase 2: generate PDF ─────────────────────────────────────────────────
  // const doc = new PDFDocument();
  // res.setHeader("Content-Type", "application/pdf");
  // res.setHeader("Content-Disposition", `attachment; filename="${report.reportId}.pdf"`);
  // doc.pipe(res);
  // ... build certificate layout from report data ...

  res.status(200).json({
    success: true,
    message: "Certificate export ready — connect pdfkit in Phase 2",
    data:    { reportId: report.reportId },
  });
}
