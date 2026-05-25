import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1, min: 0 },
    unitPrice: { type: Number, default: 0, min: 0 },
    totalPrice: { type: Number, default: 0, min: 0 }
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    storeName: { type: String, required: true, trim: true },
    purchaseDate: { type: Date },
    currency: { type: String, default: "USD", trim: true },
    items: { type: [itemSchema], default: [] },
    subtotal: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    notes: { type: String, default: "", trim: true },
    sourceImage: {
      originalName: String,
      mimeType: String,
      size: Number
    },
    rawGeminiJson: { type: mongoose.Schema.Types.Mixed }
  },
  { timestamps: true }
);

expenseSchema.index({ storeName: "text", "items.name": "text", notes: "text" });

export const Expense = mongoose.model("Expense", expenseSchema);
