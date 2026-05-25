import { env } from "../config/env.js";
import { normalizeExpense } from "../utils/normalizeExpense.js";

const receiptJsonShape = {
  storeName: "string",
  purchaseDate: "ISO date string if visible, otherwise empty string",
  currency: "string currency code or symbol",
  items: [
    {
      name: "string",
      quantity: "number",
      unitPrice: "number",
      totalPrice: "number"
    }
  ],
  subtotal: "number",
  tax: "number",
  total: "number"
};

function throwReadableGroqError(status, payload) {
  const message = payload?.error?.message || payload?.message || "Groq request failed.";
  const error = new Error(message);

  if (status === 401 || status === 403) {
    error.message = "Groq denied this API key. Check GROQ_API_KEY in backend/.env, then restart the backend.";
    error.statusCode = status;
    throw error;
  }

  if (status === 404) {
    error.message = "The configured Groq model was not found. Check GROQ_MODEL in backend/.env.";
    error.statusCode = 502;
    throw error;
  }

  error.statusCode = status >= 400 && status < 500 ? status : 502;
  throw error;
}

export async function analyzeReceiptImage(file) {
  if (!env.groqApiKey) {
    const error = new Error("GROQ_API_KEY is not configured on the server.");
    error.statusCode = 503;
    throw error;
  }

  const prompt = [
    "Analyze this receipt or bill image.",
    "Return only valid JSON. Do not include markdown, explanations, or surrounding text.",
    "Extract storeName, purchaseDate, currency, items, subtotal, tax, and total.",
    "For each item, include name, quantity, unitPrice, and totalPrice.",
    "Use numbers only for monetary fields. If a field is not visible, use 0 for numbers and empty string for text.",
    `The JSON shape must match this example: ${JSON.stringify(receiptJsonShape)}`
  ].join(" ");

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.groqApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: env.groqModel,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`
              }
            }
          ]
        }
      ],
      temperature: 0.1,
      max_completion_tokens: 2048,
      response_format: { type: "json_object" }
    })
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throwReadableGroqError(response.status, payload);
  }

  const content = payload?.choices?.[0]?.message?.content;
  let parsed;

  try {
    parsed = JSON.parse(content || "{}");
  } catch {
    const error = new Error("Groq returned an invalid JSON response.");
    error.statusCode = 502;
    throw error;
  }

  return {
    extracted: normalizeExpense(parsed),
    raw: parsed
  };
}
