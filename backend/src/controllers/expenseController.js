import { Expense } from "../models/Expense.js";
import { isDbConnected } from "../config/db.js";
import { analyzeReceiptImage } from "../services/groqService.js";
import { normalizeExpense } from "../utils/normalizeExpense.js";
import { validateExpense } from "../validators/expenseValidator.js";

export async function analyzeReceipt(req, res, next) {
  try {
    if (!req.file) {
      const error = new Error("Receipt image is required.");
      error.statusCode = 400;
      throw error;
    }

    const result = await analyzeReceiptImage(req.file);
    res.json({
      success: true,
      data: result.extracted,
      rawJson: result.raw,
      image: {
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function createExpense(req, res, next) {
  try {
    if (!isDbConnected()) {
      const error = new Error("MongoDB is not connected. Start MongoDB before saving expenses.");
      error.statusCode = 503;
      throw error;
    }

    const payload = validateExpense(req.body);
    const normalized = normalizeExpense(payload);
    const expense = await Expense.create({
      ...normalized,
      notes: payload.notes,
      rawGeminiJson: payload.rawGeminiJson
    });

    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
}

export async function listExpenses(req, res, next) {
  try {
    if (!isDbConnected()) {
      res.json({ success: true, data: [] });
      return;
    }

    const { search = "", from, to, min, max, sort = "-createdAt" } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { storeName: { $regex: search, $options: "i" } },
        { "items.name": { $regex: search, $options: "i" } },
        { notes: { $regex: search, $options: "i" } }
      ];
    }

    if (from || to) {
      filter.purchaseDate = {};
      if (from) filter.purchaseDate.$gte = new Date(from);
      if (to) filter.purchaseDate.$lte = new Date(to);
    }

    if (min || max) {
      filter.total = {};
      if (min) filter.total.$gte = Number(min);
      if (max) filter.total.$lte = Number(max);
    }

    const expenses = await Expense.find(filter).sort(sort).lean();
    res.json({ success: true, data: expenses });
  } catch (error) {
    next(error);
  }
}

export async function getAnalytics(req, res, next) {
  try {
    if (!isDbConnected()) {
      res.json({
        success: true,
        data: {
          totalSpend: 0,
          receiptCount: 0,
          averageReceipt: 0,
          byStore: [],
          byMonth: []
        }
      });
      return;
    }

    const expenses = await Expense.find().sort("-purchaseDate").lean();
    const totalSpend = expenses.reduce((sum, expense) => sum + expense.total, 0);
    const receiptCount = expenses.length;
    const averageReceipt = receiptCount ? totalSpend / receiptCount : 0;

    const byStore = Object.values(
      expenses.reduce((acc, expense) => {
        const key = expense.storeName || "Unknown";
        acc[key] ||= { name: key, total: 0, count: 0 };
        acc[key].total += expense.total;
        acc[key].count += 1;
        return acc;
      }, {})
    )
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const byMonth = Object.values(
      expenses.reduce((acc, expense) => {
        const date = expense.purchaseDate || expense.createdAt;
        const key = new Date(date).toISOString().slice(0, 7);
        acc[key] ||= { month: key, total: 0 };
        acc[key].total += expense.total;
        return acc;
      }, {})
    ).sort((a, b) => a.month.localeCompare(b.month));

    res.json({
      success: true,
      data: {
        totalSpend: Number(totalSpend.toFixed(2)),
        receiptCount,
        averageReceipt: Number(averageReceipt.toFixed(2)),
        byStore,
        byMonth
      }
    });
  } catch (error) {
    next(error);
  }
}
