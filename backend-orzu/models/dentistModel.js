import mongoose from "mongoose";
import Counter from "./counterModel.js";

const dentistSchema = new mongoose.Schema(
  {
    dentistId: {
      type: String,
      unique: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, unique: true, required: true, trim: true },
    password: { type: String, required: true },
    image: { type: String, default: "" },
    gender: {
      type: String,
      enum: ["male", "female"],
      default: "male",
    },
    speciality: { type: [String], default: [] },
    degree: { type: String, default: "" },
    experience: { type: Number, default: 0, min: 0 },
    about: { type: String, default: "" },
    available: { type: Boolean, default: true },
    slots_booked: { type: Object, default: {}, required: true },
    date: { type: Number, default: Date.now },
  },
  { minimize: false },
);

dentistSchema.pre("save", async function () {
  if (this.dentistId) return;

  const counter = await Counter.findOneAndUpdate(
    { name: "dentist" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );

  this.dentistId = `D-${counter.seq}`;
});

const dentistModel =
  mongoose.models.dentist || mongoose.model("dentist", dentistSchema);

export default dentistModel;
