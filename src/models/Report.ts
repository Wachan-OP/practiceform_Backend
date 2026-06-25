import mongoose, { Schema } from "mongoose";

// ─── Sub-schemas ──────────────────────────────────────────────────────────────
const VitalsSchema = new Schema(
  {
    pulseRate:        { type: Number, required: true },
    bpSystolic:       { type: Number, required: true },
    bpDiastolic:      { type: Number, required: true },
    heightMetres:     { type: Number, required: true },
    weightKg:         { type: Number, required: true },
    chestInflationCm: { type: Number, default: 0 },
    bmi:              { type: Number, required: true },
    temperatureF:     { type: Number, required: true },
    spo2Percent:      { type: Number, required: true },
  },
  { _id: false }
);

const EyeSchema = new Schema(
  {
    distantVisionRight: { type: String, default: "6/6" },
    distantVisionLeft:  { type: String, default: "6/6" },
    nightBlindness:     { type: String, default: "No Any Complaint" },
    colourVision:       { type: String, default: "Normal" },
  },
  { _id: false }
);

const ExaminationSchema = new Schema(
  {
    pallor:                  { type: String, default: "Not Observed" },
    lymphadenopathy:         { type: String, default: "No Any Lymphadenopathy" },
    respiratorySystem:       { type: String, default: "Air Entry Equal On Both Sides, No Added Sounds" },
    heart:                   { type: String, default: "S1,S2 Normal, No Murmur" },
    abdomen:                 { type: String, default: "Soft Nontender" },
    cns:                     { type: String, default: "No Abnormality Detected" },
    physicalHandicapped:     { type: String, default: "No" },
    eye:                     { type: EyeSchema, default: () => ({}) },
    hearingAbility:          { type: String, default: "Present" },
    communicableDisease:     { type: String, enum: ["Yes", "No"], default: "No" },
    communicableDiseaseDesc: { type: String, default: "" },
    covid19Symptoms:         { type: String, enum: ["Yes", "No"], default: "No" },
    remarks:                 { type: String, default: "Nil" },
  },
  { _id: false }
);

const DoctorSchema = new Schema(
  {
    name:               { type: String, required: true },
    qualification:      { type: String, default: "M.B.B.S." },
    registrationNumber: { type: String, required: true },
  },
  { _id: false }
);

// ─── Main Report Schema ───────────────────────────────────────────────────────
export interface IReport {
  _id:         mongoose.Types.ObjectId;
  reportId:    string;              // e.g. "R-2061"
  patientId:   mongoose.Types.ObjectId;
  sNo:         number;
  date:        string;              // "DD.MM.YYYY"
  vitals:      typeof VitalsSchema;
  examination: typeof ExaminationSchema;
  doctor:      typeof DoctorSchema;
  status:      "draft" | "submitted" | "certified";
  createdBy:   mongoose.Types.ObjectId;
  updatedBy?:  mongoose.Types.ObjectId;
  createdAt:   Date;
  updatedAt:   Date;
}

const reportSchema = new Schema<IReport>(
  {
    reportId:    { type: String, required: true, trim: true },
    patientId:   { type: Schema.Types.ObjectId, ref: "Patient", required: true },
    sNo:         { type: Number, required: true },
    date:        { type: String, required: true },
    vitals:      { type: VitalsSchema,      required: true },
    examination: { type: ExaminationSchema, required: true },
    doctor:      { type: DoctorSchema,      required: true },
    status:      { type: String, enum: ["draft", "submitted", "certified"], default: "submitted" },
    // ─── Audit trail ──────────────────────────────────────────────────────
    createdBy:   { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy:   { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
reportSchema.index({ reportId: 1 }, { unique: true });
reportSchema.index({ patientId: 1, createdAt: -1 });
reportSchema.index({ status: 1 });

export const Report = mongoose.model<IReport>("Report", reportSchema);
