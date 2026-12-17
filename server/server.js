
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 5000;

// Check required environment variable
if (!process.env.GEMINI_API_KEY) {
  console.error("ERROR: GEMINI_API_KEY is missing.");
  process.exit(1);
}

// Gemini configuration
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-3.8-flash";

// Allowed frontend addresses
const allowedOrigins = [
  "http://localhost:5173",
  "https://law-buddy-i7sq.vercel.app",
  "https://law-buddy-zeta.vercel.app",
  process.env.FRONTEND_URL
].filter(Boolean);

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.error("Blocked frontend origin:", origin);
      return callback(new Error("Origin not allowed by CORS"));
    }
  })
);

// IMPORTANT: Parse incoming JSON requests
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LawBuddy AI Server is running!",
    model: MODEL_NAME
  });
});

// Check whether Gemini error is temporary
function isTemporaryError(error) {
  const message = String(error.message || error).toUpperCase();

  const status = String(
    error.status ||
    error.code ||
    error.error?.code ||
    ""
  );

  return (
    status === "503" ||
    status === "429" ||
    status === "500" ||
    message.includes("503") ||
    message.includes("UNAVAILABLE") ||
    message.includes("HIGH DEMAND") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("429") ||
    message.includes("INTERNAL")
  );
}

// Gemini request with automatic retry
async function generateWithRetry(prompt) {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`Gemini request: attempt ${attempt}/${maxAttempts}`);

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt
      });

      return response;

    } catch (error) {
      console.error(
        `Gemini attempt ${attempt} failed:`,
        error.message
      );

      if (!isTemporaryError(error) || attempt === maxAttempts) {
        throw error;
      }

      const delay = attempt * 2000;

      console.log(`Retrying Gemini in ${delay / 1000} seconds...`);

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

// Generate legal guidance
app.post("/api/legal-guidance", async (req, res) => {
  try {
    const { category, topic, question } = req.body || {};

    // Validate input
    if (
      typeof category !== "string" ||
      typeof topic !== "string" ||
      typeof question !== "string" ||
      !category.trim() ||
      !topic.trim() ||
      !question.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide category, topic and question."
      });
    }

    if (question.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Your problem description must be 5000 characters or fewer."
      });
    }

    const prompt = `
You are LawBuddy, an Indian legal information assistant.

Explain Indian legal information in simple English.
Be careful, practical and accurate. Do not pretend to be a lawyer.

USER DETAILS

Category: ${category.trim()}
Topic: ${topic.trim()}
Problem: ${question.trim()}

Write your answer using these headings:

## 1. Understanding Your Problem
Explain the user's issue in simple words.

## 2. Relevant Indian Law and Guidelines
Mention only laws and rules you are reasonably confident apply.
Do not invent legal sections, fines, penalties, deadlines or rules.

## 3. What You Should Do
Give practical numbered steps.
Explain what documents or evidence the user should preserve
and which authority may be relevant.

## 4. Official Government and Regulatory Resources
Provide only official links you are confident are genuine.
Never invent URLs, phone numbers, complaint IDs or contact details.
If you cannot confidently provide a link, tell the user to find
the relevant authority through its official government website.

## 5. Legal Verification Status
Display exactly:

Status: NOT_INDEPENDENTLY_VERIFIED
Last verified: Not yet independently verified

Explain that this answer has not been independently checked
against the latest official sources.

## 6. Important Disclaimer
Explain that this is general educational information,
not formal legal advice.

IMPORTANT RULES

1. Never guarantee refunds, compensation or legal outcomes.
2. For traffic fines, do not state a fine amount unless the
   applicable state, jurisdiction and current official rule
   have been independently verified.
3. For banking disputes, do not invent current RBI timelines
   or customer-liability limits.
4. Explain that customer liability for unauthorized transactions
   depends on applicable RBI directions and the facts.
5. Distinguish provisional credit from final complaint resolution.
6. Never ask for OTPs, passwords, PINs, CVV numbers or other
   confidential payment credentials.
7. If facts are missing, clearly explain what the user needs
   to confirm.
8. Do not claim that you checked official sources.
9. Prefer official government and regulatory resources.
10. Keep the answer clear, organized and useful to an ordinary
    Indian citizen.
11. Do not make up legal provisions or procedures.
12. Accuracy is more important than sounding confident.
`;

    // Generate answer with retry handling
const geminiStarted = Date.now();

console.log("Gemini generation started:", new Date().toISOString());

const response = await generateWithRetry(prompt);

console.log(
  "Gemini generation completed in:",
  ((Date.now() - geminiStarted) / 1000).toFixed(2),
  "seconds"
);
    const answer =
      typeof response.text === "function"
        ? response.text()
        : response.text;

    if (!answer || !answer.trim()) {
      throw new Error("Gemini returned an empty response.");
    }

    // Send answer to frontend
    return res.status(200).json({
      success: true,
      answer: answer.trim(),
      verificationStatus: "NOT_INDEPENDENTLY_VERIFIED",
      lastVerified: null,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error("LawBuddy AI Error:", error.message);

    // Temporary Gemini availability issue
    if (isTemporaryError(error)) {
      return res.status(503).json({
        success: false,
        message: "LawBuddy AI is temporarily busy. Please try again in a few moments."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to generate legal guidance. Please try again."
    });
  }
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found."
  });
});

// General error handler
app.use((error, req, res, next) => {
  console.error("Server Error:", error.message);

  const isCorsError =
    error.message === "Origin not allowed by CORS";

  res.status(isCorsError ? 403 : 500).json({
    success: false,
    message: isCorsError
      ? "This website is not authorized to access LawBuddy AI."
      : "A server error occurred."
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`LawBuddy AI server running on port ${PORT}`);
  console.log(`Active Gemini model: ${MODEL_NAME}`);
  console.log("Official legal-source verification: NOT CONNECTED");
});
