import mongoose, { Schema } from "mongoose";

export type PhoneNumberLean = {
  _id: mongoose.Types.ObjectId;
  number: string;
  username: string;
  password: string;
  createdAt?: Date;
  updatedAt?: Date;
};

const phoneNumberSchema = new Schema(
  {
    number: { type: String, required: true, trim: true },
    username: { type: String, required: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true },
);

phoneNumberSchema.index({ number: 1 });

export const PhoneNumberModel =
  (mongoose.models.PhoneNumber as mongoose.Model<Record<string, unknown>>) ||
  mongoose.model("PhoneNumber", phoneNumberSchema);
