import mongoose from "mongoose";
import Counter from "./counterModel.js";

const userSchema = new mongoose.Schema(
  {
    patientId: { type: String, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },
    password: { type: String, default: "", select: false },
    needsPasswordSet: { type: Boolean, default: false },
    isActivated: { type: Boolean, default: false },
    image: {
      type: String,
    },
    address: {
      type: Object,
      required: true,
      default: { line1: "", line2: "" },
    },
    gender: {
      type: String,
      enum: ["Erkak", "Ayol", "Tanlanmagan"],
      default: "Tanlanmagan",
    },
    DOB: { type: String, required: true },
    phone: { type: String, unique: true, required: true },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (this.patientId) return;

  const counter = await Counter.findOneAndUpdate(
    { name: "patient" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );

  this.patientId = `B-${counter.seq}`;
});

export default mongoose.models.user || mongoose.model("user", userSchema);
