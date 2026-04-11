import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("bill") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No bill image provided" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const mimeType = file.type || "image/jpeg";

    if (!apiKey) {
      // Demo fallback — simulate AI for testing without a key
      return NextResponse.json({
        extractedAmount: "0.05",
        lineItems: ["Item A — 0.02 ETH", "Item B — 0.03 ETH"],
        merchantNameDetected: "Unknown Merchant",
        category: "General",
        confidence: 60,
        approved: true,
        reason: "Mock analysis (no API key configured)",
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `You are a welfare bill verification engine. Analyze this bill/receipt image and extract the following details. 
Respond ONLY with a valid JSON object, no markdown, no explanation.

Required JSON fields:
{
  "extractedAmount": "<total amount as decimal ETH equivalent — convert from INR using 1 ETH = 250000 INR if currency is INR, or parse if already in ETH>",
  "lineItems": ["<item1 description — amount>", "<item2 description — amount>"],
  "merchantNameDetected": "<business name from bill>",
  "category": "<one of: Food, Healthcare, Education, Housing, Agriculture, Energy, General>",
  "confidence": <0-100 integer — how confident you are this is a legitimate bill>,
  "approved": <true if bill appears legitimate and readable, false if it looks fake or unreadable>,
  "reason": "<brief explanation of your decision>"
}

Important rules:
- If the bill is clearly for food items, set category to Food
- If confidence < 50, set approved to false
- Convert all monetary values to ETH (assume 1 ETH = 250000 INR for Indian bills)
- Keep extractedAmount between 0.001 and 1.0 ETH
- List at most 5 line items`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType,
          data: base64,
        },
      },
    ]);

    const text = result.response.text().trim();

    // Strip markdown code fences if present
    const jsonText = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      // If JSON parse fails, return a structured fallback
      return NextResponse.json({
        extractedAmount: "0.01",
        lineItems: ["Could not parse bill details"],
        merchantNameDetected: "Unknown",
        category: "General",
        confidence: 30,
        approved: false,
        reason: "AI could not parse the bill clearly. Please upload a clearer image.",
      });
    }

    // Sanitize
    const amount = parseFloat(parsed.extractedAmount);
    return NextResponse.json({
      extractedAmount: isNaN(amount) || amount <= 0 ? "0.01" : Math.min(amount, 1.0).toFixed(6),
      lineItems: Array.isArray(parsed.lineItems) ? parsed.lineItems.slice(0, 5) : [],
      merchantNameDetected: parsed.merchantNameDetected || "Unknown",
      category: parsed.category || "General",
      confidence: Math.min(100, Math.max(0, parseInt(parsed.confidence) || 50)),
      approved: !!parsed.approved,
      reason: parsed.reason || "Analysis complete",
    });
  } catch (err: any) {
    console.error("verify-bill error:", err);
    return NextResponse.json(
      { error: "Bill verification failed", details: err.message },
      { status: 500 }
    );
  }
}
