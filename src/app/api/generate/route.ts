import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { GenerationService } from "@/lib/ai/generation-service";

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  if (typeof error === "object" && error !== null) {
    const candidate = error as {
      message?: unknown;
      error?: { message?: unknown; status?: unknown; code?: unknown };
      status?: unknown;
      code?: unknown;
    };

    if (typeof candidate.error?.message === "string" && candidate.error.message.trim()) {
      return candidate.error.message;
    }

    if (typeof candidate.message === "string" && candidate.message.trim()) {
      return candidate.message;
    }

    if (candidate.error?.status || candidate.error?.code || candidate.status || candidate.code) {
      return JSON.stringify({
        error: candidate.error,
        status: candidate.status,
        code: candidate.code,
      });
    }
  }

  return "Generation failed";
}



type TemplateField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "email" | "image";
};

function shouldRemoveBgForKey(key: string) {
  return /(portrait|photo|headshot|person|selfie)/i.test(key);
}

async function blobToBase64(blob: Blob) {
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer).toString("base64");
}

export async function POST(req: Request) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing GEMINI_API_KEY environment variable." },
      { status: 500 }
    );
  }

  const aiService = new GenerationService(apiKey);

  try {
    const supabase = await createClient();

    const user = { id: 'test_user_123' }; // Mock user ID for testing

    // Parse Request
    const formData = await req.formData();
    const templateId = formData.get("template_id") as string;
    
    if (!templateId) {
      return NextResponse.json({ error: "Template ID is required" }, { status: 400 });
    }

    // Fetch Template
    const { data: template, error: templateError } = await supabase
      .from("templates")
      .select("*")
      .eq("id", templateId)
      .single();

    if (templateError || !template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const templateConfig = Array.isArray(template.config) ? (template.config as TemplateField[]) : [];
    const imageFields = templateConfig.filter((field) => field.type === "image");

    const templateImageFromClient = formData.get("template_image");
    let templateBlob: Blob | null = null;
    let templateMimeType = "image/png";

    if (templateImageFromClient instanceof File && templateImageFromClient.size > 0) {
      templateBlob = templateImageFromClient;
      templateMimeType = templateImageFromClient.type || "image/png";
    } else if (typeof template.thumbnail_url === "string" && template.thumbnail_url) {
      const res = await fetch(template.thumbnail_url);
      if (res.ok) {
        templateBlob = await res.blob();
        templateMimeType = templateBlob.type || "image/png";
      }
    }

    if (!templateBlob) {
      return NextResponse.json(
        { error: "Template image is missing. Re-upload Template Image in Admin." },
        { status: 400 }
      );
    }

    const styleReference = {
        data: await blobToBase64(templateBlob),
        mimeType: templateMimeType
    };

    const subjectReferences: Array<{ data: string; mimeType: string }> = [];
    let nextSubjectId = 1;

    for (const field of imageFields) {
      const value = formData.get(field.key);

      if (!(value instanceof File) || value.size === 0) {
        continue;
      }

      let processedBlob: Blob = value;
      let processedMimeType = value.type || "image/png";

      if (process.env.REMOVE_BG_API_KEY && shouldRemoveBgForKey(field.key)) {
        const removeBgFormData = new FormData();
        removeBgFormData.append("image_file", value);
        removeBgFormData.append("size", "auto");

        try {
          const bgRemovalRes = await fetch("https://api.remove.bg/v1.0/removebg", {
            method: "POST",
            headers: {
              "X-Api-Key": process.env.REMOVE_BG_API_KEY,
            },
            body: removeBgFormData,
          });

          if (bgRemovalRes.ok) {
            processedBlob = await bgRemovalRes.blob();
            processedMimeType = processedBlob.type || "image/png";
          }
        } catch (err) {
          console.error("Error calling Remove.bg:", err);
        }
      }

      subjectReferences.push({
        data: await blobToBase64(processedBlob),
        mimeType: processedMimeType,
      });

      // Use either [1] or [SUBJECT_1] to be safe
      formData.set(field.key, `[SUBJECT_${nextSubjectId++}]`);
    }

    // 3. Update the master JSON/prompt with user fields
    let promptString = JSON.stringify(template.master_json);

    // Replace all tags from form data
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string") {
        const regex = new RegExp(`{{${key}}}`, "g");
        promptString = promptString.replace(regex, value);
      }
    }

    // Parse to extract the design synthesis prompt
    const finalConfig = JSON.parse(promptString);
    const generationPrompt = finalConfig.prompt || promptString;

    // 4. Nano Banana Execution
    let generatedImageBase64 = "";
    try {
      const result = await aiService.generateMultimodal({
          prompt: generationPrompt,
          styleReference,
          subjectReferences
      });

      if (result.type === 'image' && result.data) {
          generatedImageBase64 = result.data;
      } else if (result.type === 'text') {
          throw new Error("AI returned text instead of a design synthesis result: " + result.text);
      } else {
          throw new Error("No image generated by Nano Banana");
      }
    } catch (genError: unknown) {
      const message = getErrorMessage(genError);
      if (message.includes("safety") || message.includes("blocked")) {
        return NextResponse.json({ 
          error: "Content safety block. Please try a different photo/text." 
        }, { status: 400 });
      }
      throw genError;
    }

    // Upload generated image to Supabase
    const resultFileName = `result_${user.id}_${Date.now()}.png`;
    const imageBuffer = Buffer.from(generatedImageBase64, 'base64');
    
    const { error: resultUploadError } = await supabase.storage
      .from("processed") // or a separate 'generations' bucket
      .upload(resultFileName, imageBuffer, { contentType: 'image/png' });

    if (resultUploadError) {
      return NextResponse.json({ error: "Failed to save generated image" }, { status: 500 });
    }

    const { data: resultUrlData } = supabase.storage
      .from("processed")
      .getPublicUrl(resultFileName);

    const resultUrl = resultUrlData.publicUrl;

    // 5. Transaction Finalization
    // TEMPORARY OVERRIDE: Do not deduct token
    /*
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ token_balance: profile.token_balance - 1 })
      .eq("id", user.id);

    if (updateError) {
      // Rollback or log error
      console.error("Failed to deduct token:", updateError);
    }
    */

    // Save to generations table
    // TEMPORARY OVERRIDE: Skip saving to generations since we don't have a real user in the profiles table
    /*
    const { error: genInsertError } = await supabase
      .from("generations")
      .insert({
        user_id: user.id,
        template_id: templateId,
        result_url: resultUrl
      });

    if (genInsertError) {
      console.error("Failed to save generation record:", genInsertError);
    }
    */

    return NextResponse.json({ success: true, result_url: resultUrl });
  } catch (error: unknown) {
    const message = getErrorMessage(error);
    console.error("Generate API Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
