import mongoose from "mongoose";

const { Schema } = mongoose;

const xraySchema = new Schema(
  {
    path: { type: String, required: true },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
    sizeBytes: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const paymentSchema = new Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, required: true, default: Date.now },
    method: { type: String, default: "CASH" },
    source: { type: String, default: "ADMIN_CONFIRM" },
    note: { type: String, default: "" },
  },
  { _id: false },
);

const treatmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "user", required: true },
    dentistId: { type: Schema.Types.ObjectId, ref: "dentist", required: true },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "appointment",
      required: true,
      unique: true,
    },

    diagnosis: { type: String, default: "" },
    procedures: { type: String, default: "" },
    nextStep: { type: String, default: "" },
    nextVisitDate: { type: String, default: "" },
    nextVisitTime: { type: String, default: "" },
    xrays: { type: [xraySchema], default: [] },
    nextAppointmentId: {
      type: Schema.Types.ObjectId,
      ref: "appointment",
      default: null,
    },
    amount: { type: Number, required: true, default: 0, min: 0 },
    paidAmount: { type: Number, required: true, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PARTIAL", "PAID"],
      default: "UNPAID",
    },
    payments: { type: [paymentSchema], default: [] },
    lastPaidAt: { type: Date, default: null },
    requestedPaidNow: { type: Number, default: 0, min: 0 },
    requestedPaidNowAt: { type: Date, default: null },
  },
  { timestamps: true },
);

treatmentSchema.virtual("debt").get(function () {
  const d = (this.amount || 0) - (this.paidAmount || 0);
  return d > 0 ? d : 0;
});

const treatmentModel =
  mongoose.models.treatment || mongoose.model("treatment", treatmentSchema);

export default treatmentModel;
