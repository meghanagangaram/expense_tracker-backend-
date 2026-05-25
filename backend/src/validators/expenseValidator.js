import { z } from "zod";

const itemSchema = z.object({
  name: z.string().trim().min(1, "Item name is required"),
  quantity: z.coerce.number().min(0).default(1),
  unitPrice: z.coerce.number().min(0).default(0),
  totalPrice: z.coerce.number().min(0).default(0)
});

export const expenseSchema = z.object({
  storeName: z.string().trim().min(1, "Store name is required"),
  purchaseDate: z.string().optional().nullable(),
  currency: z.string().trim().min(1).max(8).default("USD"),
  items: z.array(itemSchema).default([]),
  subtotal: z.coerce.number().min(0).default(0),
  tax: z.coerce.number().min(0).default(0),
  total: z.coerce.number().min(0, "Total must be zero or greater"),
  notes: z.string().trim().optional().default(""),
  rawGeminiJson: z.unknown().optional()
});

export function validateExpense(payload) {
  const result = expenseSchema.safeParse(payload);
  if (!result.success) {
    const error = new Error("Expense validation failed");
    error.statusCode = 400;
    error.details = result.error.flatten();
    throw error;
  }
  return result.data;
}
