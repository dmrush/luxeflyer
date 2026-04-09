import { GoogleGenAI } from "@google/genai";

export class GenerationService {
  private client: GoogleGenAI;
  private modelName = "gemini-2.5-flash-image";

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: 120000 } // Extended 120s timeout for multi-image synthesis
    });
  }

  /**
   * Generates a flyer image using High-Fidelity Design Synthesis (Nano Banana)
   */
  async generateMultimodal(params: {
    prompt: string;
    styleReference: { data: string; mimeType: string };
    subjectReferences: Array<{ data: string; mimeType: string }>;
  }) {
    const contents: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];

    // 1. Build Dynamic Mappings
    const visualMapping = params.subjectReferences
      .map((_, i) => `   - IMAGE ${i + 2} = SUBJECT_${i + 1}`)
      .join('\n');

    const identityBinding = params.subjectReferences
      .map((_, i) => `   - Map IMAGE ${i + 2} (SUBJECT_${i + 1}) specifically to the location marked for [${i + 1}] or [SUBJECT_${i + 1}] in the JSON.`)
      .join('\n');

    // 2. The core synthesis instruction
    const systemPrompt = `You are an elite graphic design AI specializing in High-Fidelity Design Synthesis.
Your task is to synthesize a new flyer by following these strict constraints:

### PHASE 1: VISUAL MAPPING
1. IMAGE 1 is the [STYLE_REFERENCE]. It is your absolute blueprint for layout, typography, and color.
2. The subsequent images are your [SUBJECT_INPUTS], labeled sequentially:
${visualMapping || "   - (No subjects provided)"}

### PHASE 2: SYNTHESIS LOGIC
3. MANDATORY MULTI-SUBJECT USAGE: You must account for every SUBJECT_REFERENCE provided. If the USER_JSON_DATA mentions [SUBJECT_1] and [SUBJECT_2], you are strictly prohibited from omitting either.
4. IDENTITY BINDING: 
${identityBinding || "   - (No subject binding required)"}
5. SUBJECT ISOLATION: For every [SUBJECT_INPUT], perform a virtual "cutout" to remove its background before placing it into the design.

### PHASE 3: COMPOSITIONAL FIDELITY
6. SELECTIVE REPLACEMENT: Replace the placeholder subjects in IMAGE 1 with these mapped assets at the exact scale and position defined in the USER_JSON_DATA. 
7. PRESERVATION RULE: Any background elements, decorative images, or secondary subjects in IMAGE 1 that are NOT explicitly mentioned for replacement (via [SUBJECT_N] tags) in the USER_JSON_DATA must be PRESERVED exactly as they are.
8. SEAMLESS INTEGRATION: Match the lighting, shadows, and grain of the new subjects to the [STYLE_REFERENCE] so they appear as part of the original shot.
9. NEVER return the original [STYLE_REFERENCE] subjects when provided with [SUBJECT_INPUTS]. Always override the template placeholders with user assets.


USER_JSON_DATA:
${params.prompt}`;

    // Part 1: Instruction Text (System Prompt + Merged Data)
    contents.push({ text: systemPrompt });

    // Part 2: Style Reference (IMAGE 1)
    contents.push({
      inlineData: {
        data: params.styleReference.data,
        mimeType: params.styleReference.mimeType,
      },
    });

    // Part 3+: Subject References (IMAGE 2, 3, etc.)
    for (let i = 0; i < params.subjectReferences.length; i++) {
      const subject = params.subjectReferences[i];
      contents.push({
        inlineData: {
          data: subject.data,
          mimeType: subject.mimeType,
        },
      });
    }

    console.log(`[GenerationService] Submitting High-Fidelity request to ${this.modelName}...`);

    const response = await this.client.models.generateContent({
      model: this.modelName,
      contents: contents,
    });

    const candidate = response.candidates?.[0];
    const imagePart = candidate?.content?.parts?.find(p => p.inlineData);

    if (imagePart?.inlineData?.data) {
      return {
        type: 'image',
        data: imagePart.inlineData.data,
        mimeType: imagePart.inlineData.mimeType || 'image/png'
      };
    }

    const textPart = candidate?.content?.parts?.find(p => p.text);
    if (textPart?.text) {
      return {
        type: 'text',
        text: textPart.text
      };
    }

    throw new Error("No usable data returned from Gemini");
  }
}
