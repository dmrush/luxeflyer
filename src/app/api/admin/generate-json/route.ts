import { NextResponse } from "next/server";
import { GenerationService } from "@/lib/ai/generation-service";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const image = formData.get("image") as File;

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const arrayBuffer = await image.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = image.type || "image/jpeg";

    const prompt = `Analyze this template flyer layout and styling perfectly. Generate a highly detailed master JSON prompt representing the structure, text colors, background elements, fonts, and layout alignment. Replace any specific text (like a person's name, event date, specific title, or random placeholder copy) with dynamic bracket tags like {{name}}, {{date}}, {{title}}. Return ONLY valid JSON, without any markdown formatting or \`\`\` blocks, beginning with { and ending with }.`;

    const aiService = new GenerationService(process.env.GEMINI_API_KEY || "");
    
    console.log("[Admin API] Analyzing image for JSON generation...");
    
    // We use a simplified multimodal request here just to get the JSON back
    // (We put the prompt and the image in the parts)
    const result = await aiService.generateMultimodal({
      prompt,
      styleReference: { data: base64Data, mimeType },
      subjectReferences: []
    });

    if (result.type === 'text' && result.text) {
        // Cleanup possible markdown
        let cleaned = result.text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
        return NextResponse.json({ json: cleaned });
    }

    throw new Error("Failed to generate layout analysis");

  } catch (error: any) {
    console.error("[Admin API] JSON Generation Error:", error);
    return NextResponse.json({ error: 'Analysis failed: ' + error.message }, { status: 500 });
  }
}
