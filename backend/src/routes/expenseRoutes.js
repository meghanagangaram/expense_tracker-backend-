import express from "express";
import {
  analyzeReceipt,
  createExpense,
  getAnalytics,
  listExpenses
} from "../controllers/expenseController.js";
import { uploadReceipt } from "../middleware/upload.js";

export const expenseRouter = express.Router();

expenseRouter.post("/analyze", uploadReceipt.single("receipt"), analyzeReceipt);
expenseRouter.post("/", createExpense);
expenseRouter.get("/", listExpenses);
expenseRouter.get("/analytics", getAnalytics);
