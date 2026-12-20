
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 5000;

// Check API key
if (!process.env.GEMINI_API_KEY) {
  console.error("ERROR: GEMINI_API_KEY is missing.");
  process.exit(1);
}

// Gemini setup
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-3.8-flash";

// Allowed frontend domains
const allowedOrigins = [
  "http://localhost:5173",
  "https://law-buddy-i7sq.vercel.app",
  "https://law-buddy-zeta.vercel.app",
  process.env.FRONTEND_URL
].filter(Boolean);

// Allow matching LawBuddy Vercel preview URLs
function isAllowedOrigin(origin) {
  if (!origin) return true;

  if (allowedOrigins.includes(origin)) {
    return true;
  }

  return /^https:\/\/law-buddy(?:-[a-z0-9-]+)?\.vercel\.app$/.test(origin);
}

// CORS
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      console.error("Blocked frontend origin:", origin);
      return callback(new Error("Origin not allowed by CORS"));
    }
  })
);

// Parse JSON
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LawBuddy AI Server is running!",
    model: MODEL_NAME
  });
});

// Check temporary Gemini errors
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

// Generate legal guidance
app.post("/api/legal-guidance", async (req, res) => {
  const requestStarted = Date.now();

  console.log("New legal guidance request received.");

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

    // Concise prompt with legal accuracy safeguards
    const prompt = `
You are LawBuddy, an Indian legal information assistant.
Explain Indian legal information in simple English.
Be practical, careful and accurate. Do not pretend to be a lawyer.

CATEGORY: ${category.trim()}
TOPIC: ${topic.trim()}
USER'S PROBLEM: ${question.trim()}

Give a concise, useful answer using these headings:

## 1. Understanding Your Problem
Explain the user's issue simply.

## 2. Relevant Indian Law and Guidelines
Mention only laws you are reasonably confident apply.
Never invent legal sections, fines, penalties or deadlines.

## 3. What You Should Do
Give clear numbered steps.
Mention useful documents and relevant authorities.

## 4. Official Government and Regulatory Resources
Provide only genuine official links you are confident about.
Never invent URLs, phone numbers or contact details.

## 5. Legal Verification Status
Display exactly:

Status: NOT_INDEPENDENTLY_VERIFIED
Last verified: Not yet independently verified

Explain that the answer has not been independently checked
against the latest official sources.

## 6. Important Disclaimer
This is general educational information, not formal legal advice.

IMPORTANT ACCURACY RULES:

1. Never guarantee refunds, compensation or legal outcomes.
2. Do not give traffic fine amounts without current official verification
   of the applicable jurisdiction and rule.
3. Do not invent RBI timelines or customer-liability limits.
4. Explain that unauthorized banking transaction liability depends
   on applicable RBI directions and the facts.
5. Distinguish provisional credit from final complaint resolution.
6. Never request OTPs, passwords, PINs or CVV numbers.
7. Explain what facts the user needs to confirm if information is missing.
8. Never claim that official sources were checked when they were not.
9. Prefer official government and regulatory resources.
10. Accuracy is more important than sounding confident.
11. Keep the answer clear, concise and useful to an ordinary Indian citizen.
`;

    // One Gemini request, without application-level retries
    const geminiStarted = Date.now();

    console.log("Gemini generation started:", new Date().toISOString());

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        temperature: 0.2,
        maxOutputTokens: 1000
      }
    });

    const geminiTime =
      ((Date.now() - geminiStarted) / 1000).toFixed(2);

    console.log("Gemini generation completed in:", geminiTime, "seconds");

    const answer =
      typeof response.text === "function"
        ? response.text()
        : response.text;

    if (!answer || !answer.trim()) {
      throw new Error("Gemini returned an empty response.");
    }

    const totalTime =
      ((Date.now() - requestStarted) / 1000).toFixed(2);

    console.log("Total backend request time:", totalTime, "seconds");

    return res.status(200).json({
      success: true,
      answer: answer.trim(),
      verificationStatus: "NOT_INDEPENDENTLY_VERIFIED",
      lastVerified: null,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error("LawBuddy AI Error:", error.message);

    const failedTime =
      ((Date.now() - requestStarted) / 1000).toFixed(2);

    console.log("Failed request time:", failedTime, "seconds");

    if (isTemporaryError(error)) {
      return res.status(503).json({
        success: false,
        message: "LawBuddy AI is temporarily busy. Please try again shortly."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to generate legal guidance. Please try again."
    });
  }
});

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found."
  });
});

// Error handler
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

// Start backend
app.listen(PORT, "0.0.0.0", () => {
  console.log(`LawBuddy AI server running on port ${PORT}`);
  console.log(`Active Gemini model: ${MODEL_NAME}`);
  console.log("Official legal-source verification: NOT CONNECTED");
});
