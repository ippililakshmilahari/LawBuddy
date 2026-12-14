
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Gemini configuration
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL_NAME = "gemini-3.8-flash";

// Health check
app.get("/", (req, res) => {
  res.send("LawBuddy AI Server is running!");
});

// Generate legal guidance
app.post("/api/legal-guidance", async (req, res) => {
  try {
    const { category, topic, question } = req.body;

    // Validate request
    if (!category || !topic || !question) {
      return res.status(400).json({
        success: false,
        message: "Category, topic and question are required.",
      });
    }

    const prompt = `
You are LawBuddy, an Indian legal information assistant.

Your purpose is to explain Indian laws, legal rights, procedures,
complaint mechanisms and practical steps in simple English.

USER INFORMATION:

Selected Category: ${category}
Selected Legal Topic: ${topic}
User's Problem: ${question}

YOUR RESPONSE MUST FOLLOW THIS STRUCTURE:

## 1. Understanding Your Problem
Briefly explain what the user's problem means.

## 2. Relevant Indian Law and Guidelines
Explain the relevant Indian laws, rules or regulatory guidelines.

Mention the applicable law only when you have sufficient
confidence that it is relevant.

Do not invent legal sections, circular numbers, fines,
penalties, deadlines or legal requirements.

## 3. What You Should Do
Give clear, practical, numbered steps.

Explain where to complain, what documents to preserve
and which authority may be approached.

## 4. Official Government and Regulatory Resources
Provide relevant official websites and direct links.

Prefer official sources such as:
- Reserve Bank of India
- National Cyber Crime Reporting Portal
- Government of India
- Relevant state government departments
- Other applicable regulatory authorities

Never invent URLs.

## 5. Legal Verification Status
Clearly display:

Status: NOT_INDEPENDENTLY_VERIFIED
Last verified: Not yet independently verified

Explain that the information has not been independently
checked against the latest official sources.

## 6. Important Disclaimer
Explain that the guidance is educational and general
information, not formal legal advice.

IMPORTANT LEGAL ACCURACY RULES:

1. Never guarantee a refund, compensation, case outcome
   or legal result.

2. For unauthorized banking transactions, explain that
   customer liability depends on the applicable RBI
   directions, the type of bank, the cause of the transaction,
   customer negligence and reporting time.

3. Do not automatically apply old RBI reporting timelines
   or liability limits. Do not present specific amounts
   or timelines as current unless they have been checked
   against the applicable official RBI directions.

4. Clearly distinguish provisional credit (shadow reversal)
   from final resolution of a complaint.

5. Explain that sharing OTPs, PINs, passwords or other
   payment credentials may affect customer liability,
   depending on the applicable rules and circumstances.

6. For traffic fines, verify the applicable state,
   jurisdiction and current official rules before stating
   a fine amount.

7. If current official rules cannot be independently checked,
   clearly say that the information has not been independently
   verified against the latest official rules.

8. Never claim that you checked an official source unless
   the backend actually retrieved and verified that source.

9. Do not make up complaint numbers, contact details,
   official links or government procedures.

10. If important facts are missing, explain what additional
    information the user needs to confirm.

11. Give priority to official government and regulatory
    sources rather than blogs or unofficial websites.

12. Keep the response simple, organized, helpful and easy
    for an ordinary Indian citizen to understand.

13. Do not request OTPs, passwords, PINs, CVV numbers
    or other confidential banking information.

Remember: Accuracy is more important than giving a
confident-sounding answer.
`;

    // Generate AI guidance
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });

    const answer = response.text;

    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }

    // Send response to frontend
    return res.status(200).json({
      success: true,
      answer: answer,
      verificationStatus: "NOT_INDEPENDENTLY_VERIFIED",
      lastVerified: null,
      generatedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error("LawBuddy AI Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate legal guidance. Please try again.",
    });
  }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`LawBuddy AI server running on port ${PORT}`);
  console.log(`ACTIVE GEMINI MODEL: ${MODEL_NAME}`);
  console.log("LEGAL SOURCE VERIFICATION: NOT YET CONNECTED");
});
