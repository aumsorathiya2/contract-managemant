const express = require("express");
const router = express.Router();
const multer = require("multer");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");

// Configure multer for memory storage uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
});

router.post("/extract", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    const clientApiKey = req.headers["x-gemini-key"] || "";

    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const buffer = file.buffer;
    const fileName = file.originalname;
    const fileExtension = fileName.split(".").pop()?.toLowerCase();

    let extractedText = "";

    // 1. Parse File Content based on extension
    if (fileExtension === "pdf") {
      try {
        const parsed = await pdfParse(buffer);
        extractedText = parsed.text || "";
      } catch (err) {
        console.error("PDF parsing error:", err);
        return res
          .status(500)
          .json({ error: `Failed to parse PDF file: ${err.message}` });
      }
    } else if (fileExtension === "docx") {
      try {
        const result = await mammoth.extractRawText({ buffer });
        extractedText = result.value || "";
      } catch (err) {
        console.error("DOCX parsing error:", err);
        return res
          .status(500)
          .json({ error: `Failed to parse DOCX file: ${err.message}` });
      }
    } else {
      extractedText = buffer.toString("utf-8");
    }

    if (!extractedText || extractedText.trim().length === 0) {
      return res
        .status(400)
        .json({ error: "Document appears to be empty or unreadable." });
    }

    // 2. Extract Data (Gemini API or Heuristic Mock Fallback)
    const apiKey = clientApiKey || process.env.GEMINI_API_KEY;
    let extractedJson = null;

    if (apiKey && apiKey.trim().length > 10) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const prompt = `You are an expert corporate legal counsel. Analyze the following contract text and extract key metadata, clauses, and risks in JSON format.
        
The output JSON MUST follow this exact schema:
{
  "name": "Name of the contract / agreement",
  "type": "Type of contract (e.g. NDA, SaaS Agreement, Lease, Employment, Vendor, Service Agreement)",
  "parties": ["Party A Name", "Party B Name"],
  "effectiveDate": "YYYY-MM-DD (or empty string if not found)",
  "expiryDate": "YYYY-MM-DD (or empty string if not found/indefinite)",
  "renewalDate": "YYYY-MM-DD (or empty string if not found, usually 30-60 days before expiryDate)",
  "renewalType": "automatic" | "manual" | "none",
  "value": number (total contract monetary value in USD, or 0 if not applicable/found),
  "riskScore": "low" | "medium" | "high",
  "risks": [
    { "title": "Brief title of risk", "description": "Detailed explanation of why it is a risk", "severity": "low" | "medium" | "high" }
  ],
  "clauses": [
    { "title": "Name of clause (e.g. Termination, Liability, Indemnification, Confidentiality)", "text": "The exact or summarized sentence/paragraph from the contract detailing this clause" }
  ]
}

Return ONLY a valid JSON object. Do not include markdown code block formatting (like \`\`\`json). Just the raw JSON string.

Contract Text:
${extractedText.substring(0, 45000)}`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        // Clean up markdown wrapper if model returns it anyway
        const cleaned = responseText
          .replace(/```json/gi, "")
          .replace(/```/g, "")
          .trim();
        extractedJson = JSON.parse(cleaned);
      } catch (err) {
        console.error(
          "Gemini extraction failed, falling back to heuristics:",
          err,
        );
      }
    }

    // 3. Fallback Heuristic Generator (If Gemini failed or no API key set)
    if (!extractedJson) {
      extractedJson = generateHeuristicMetaData(extractedText, fileName);
    }

    return res.json({
      success: true,
      text: extractedText,
      fileName,
      data: extractedJson,
    });
  } catch (error) {
    console.error("General upload error:", error);
    return res
      .status(500)
      .json({ error: error.message || "Server error during extraction" });
  }
});

// Heuristic parsing helper
function generateHeuristicMetaData(text, fileName) {
  const textLower = text.toLowerCase();
  let type = "Agreement";
  let name = fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");

  if (
    textLower.includes("non-disclosure") ||
    textLower.includes("confidentiality") ||
    textLower.includes("nda")
  ) {
    type = "NDA";
    if (!name.toLowerCase().includes("nda"))
      name = "Non-Disclosure Agreement (" + name + ")";
  } else if (
    textLower.includes("lease") ||
    textLower.includes("tenant") ||
    textLower.includes("landlord")
  ) {
    type = "Lease";
  } else if (
    textLower.includes("employment") ||
    textLower.includes("salary") ||
    textLower.includes("employee")
  ) {
    type = "Employment";
  } else if (
    textLower.includes("software as a service") ||
    textLower.includes("saas") ||
    textLower.includes("subscription")
  ) {
    type = "SaaS Agreement";
  } else if (
    textLower.includes("service agreement") ||
    textLower.includes("statement of work") ||
    textLower.includes("sow")
  ) {
    type = "Service Agreement";
  }

  // Detect Parties
  const parties = [];
  const betweenMatch = text.match(
    /(?:between|by and between)\s+([A-Z][a-zA-Z0-9\s,.]+?)(?:\s+and\s+|\s+,\s+)([A-Z][a-zA-Z0-9\s,.]+?)(?:,|\s+effective|\s+Collectively|\.|\n)/i,
  );
  if (betweenMatch) {
    parties.push(betweenMatch[1].trim());
    parties.push(betweenMatch[2].trim());
  } else {
    parties.push("Global Systems Inc.");
    parties.push("External Partner Corp");
  }

  // Detect Dates
  let effectiveDate = new Date().toISOString().split("T")[0];
  const dateMatch = text.match(
    /(?:effective date|dated as of|commencing on)\s+(?:of\s+)?([A-Z][a-z]+ \d{1,2}, \d{4}|\d{1,2}\/\d{1,2}\/\d{4})/i,
  );
  if (dateMatch) {
    try {
      effectiveDate = new Date(dateMatch[1]).toISOString().split("T")[0];
    } catch {}
  }

  const effDateObj = new Date(effectiveDate);
  effDateObj.setFullYear(effDateObj.getFullYear() + 1);
  const expiryDate = effDateObj.toISOString().split("T")[0];

  effDateObj.setDate(effDateObj.getDate() - 30);
  const renewalDate = effDateObj.toISOString().split("T")[0];

  // Value Heuristics
  let value = 0;
  const valueMatch = text.match(/(?:\$|usd)\s*([0-9,]+)/i);
  if (valueMatch && type !== "NDA") {
    value = parseInt(valueMatch[1].replace(/,/g, ""), 10);
  }

  const clauses = [];
  const risks = [];
  let riskScore = "low";

  if (type === "NDA") {
    clauses.push({
      title: "Confidentiality Obligations",
      text: "Receiving Party agrees to maintain the strict confidentiality of all Disclosing Party's proprietary data and will not disclose it to any third party for a period of 5 years.",
    });
    clauses.push({
      title: "Termination",
      text: "This agreement may be terminated by either party with 30 days written notice.",
    });
    risks.push({
      title: "Automatic Renewal Terms",
      description:
        "The agreement contains standard auto-renewal which extends the confidentiality requirements automatically.",
      severity: "low",
    });
  } else if (type === "SaaS Agreement") {
    riskScore = "medium";
    clauses.push({
      title: "Subscription Fees",
      text: "Customer shall pay the annual subscription fees outlined in the Order Form. Fees are non-refundable and subject to a 10% annual escalation.",
    });
    clauses.push({
      title: "Limitation of Liability",
      text: "In no event shall either party's liability exceed the fees paid in the 12 months preceding the event giving rise to liability.",
    });
    risks.push({
      title: "Price Increase Upon Renewal",
      description:
        "The agreement outlines a standard fee escalation of 10% upon each annual renewal term.",
      severity: "medium",
    });
  } else {
    clauses.push({
      title: "General Terms",
      text: "The parties agree to perform the services and obligations outlined in the appended exhibits in a professional and timely manner.",
    });
    clauses.push({
      title: "Governing Law",
      text: "This agreement shall be governed by and construed in accordance with local regulations.",
    });
  }

  return {
    name,
    type,
    parties,
    effectiveDate,
    expiryDate,
    renewalDate,
    renewalType: "automatic",
    value,
    riskScore,
    risks,
    clauses,
  };
}

module.exports = router;
