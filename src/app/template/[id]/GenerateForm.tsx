"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Sparkles, Wand2, Download, CheckCircle2, ChevronRight, Image as ImageIcon } from "lucide-react";
import useSWRMutation from "swr/mutation";

type TemplateFieldType = "text" | "textarea" | "number" | "email" | "image";

type TemplateField = {
  key: string;
  label: string;
  type: TemplateFieldType;
};

type Template = {
  id: string;
  thumbnail_url?: string | null;
  config: TemplateField[];
};

type GenerateResponse = {
  success: boolean;
  result_url: string;
};

async function generateFlyer(url: string, { arg }: { arg: FormData }) {
  const response = await fetch(url, {
    method: "POST",
    body: arg,
  });
  
  const data = (await response.json()) as { error?: string; success?: boolean; result_url?: string };
  if (!response.ok) {
    throw new Error(data.error ?? "Generation failed");
  }
  return data as GenerateResponse;
}

export function GenerateForm({ template }: { template: Template }) {
  const [processingStep, setProcessingStep] = useState<string>("");
  const [showResult, setShowResult] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const { trigger, isMutating, data } = useSWRMutation<GenerateResponse, Error, string, FormData>(
    "/api/generate",
    generateFlyer,
    {
        onSuccess: () => {
            setShowResult(true);
            setTimeout(() => {
                resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        }
    }
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.append("template_id", template.id);

    try {
      if (template.thumbnail_url) {
        setProcessingStep("Initializing Multimodal Fusion...");
        const response = await fetch(template.thumbnail_url);
        if (response.ok) {
          const blob = await response.blob();
          const file = new File([blob], "template-image", { type: blob.type || "image/png" });
          formData.set("template_image", file);
        }
      }

      setProcessingStep("Removing background...");
      // Simulation steps for UX
      const steps = [
        "Analyzing layout geometry...",
        "Applying design synthesis...",
        "Rendering HD aesthetics...",
        "Finalizing result..."
      ];
      
      let stepIndex = 0;
      const interval = setInterval(() => {
        if (stepIndex < steps.length) {
            setProcessingStep(steps[stepIndex]);
            stepIndex++;
        } else {
            clearInterval(interval);
        }
      }, 3000);

      await trigger(formData);
      
      toast.success("Elite Flyer Generated!");
      clearInterval(interval);
      setProcessingStep("");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Generation failed";
      toast.error(message);
      setProcessingStep("");
    }
  };

  return (
    <div className="space-y-12">
      <Card className="rounded-[2rem] border-0 bg-white shadow-2xl shadow-slate-200/50 overflow-hidden">
        <CardContent className="p-8 md:p-12">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {template.config.map((field) => (
                <div key={field.key} className="space-y-3 group/field">
                    <Label htmlFor={field.key} className="text-sm font-bold text-slate-700 ml-1 flex items-center justify-between">
                        {field.label}
                        {field.type === 'image' && <ImageIcon className="w-4 h-4 text-slate-300 group-focus-within/field:text-primary transition-colors" />}
                    </Label>
                    {field.type === "textarea" ? (
                    <Textarea 
                        id={field.key} 
                        name={field.key} 
                        required 
                        className="rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-primary/20 focus:border-primary transition-all resize-none min-h-[120px] p-4 text-slate-900" 
                        placeholder={`Enter ${field.label}...`}
                    />
                    ) : field.type === "image" ? (
                    <div className="relative">
                        <Input 
                            type="file" 
                            id={field.key} 
                            name={field.key} 
                            accept="image/*" 
                            required 
                            className="rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-primary/20 focus:border-primary cursor-pointer h-14 pl-4 pt-4 pb-2"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300">
                            <Sparkles className="w-5 h-5" />
                        </div>
                    </div>
                    ) : (
                    <Input 
                        type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'} 
                        id={field.key} 
                        name={field.key} 
                        required 
                        className="rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white h-14 px-4 focus:ring-primary/20 focus:border-primary transition-all text-slate-900" 
                        placeholder={`e.g. ${field.label}`}
                    />
                    )}
                </div>
                ))}
            </div>

            <button 
                type="submit" 
                className={`w-full py-5 rounded-2xl font-bold transition-all flex items-center justify-center gap-3 shadow-xl ${
                    isMutating 
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                    : 'bg-primary text-white hover:bg-slate-900 hover:shadow-primary/20 active:scale-[0.98]'
                }`}
                disabled={isMutating}
            >
              {isMutating ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="animate-pulse">{processingStep || "Synthesizing..."}</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                  <span className="text-lg">Generate (Free Session)</span>
                  <ChevronRight className="w-5 h-5 ml-2 opacity-50" />
                </>
              )}
            </button>
            
            <p className="text-center text-xs text-slate-400 font-medium tracking-wide">
                By generating, you agree to our Creative Design Policy.
            </p>
          </form>
        </CardContent>
      </Card>

      {/* Premium Result Section */}
      {data?.result_url && showResult && (
        <div ref={resultRef} className="mt-20 scroll-mt-10 animate-fade-in-up">
            <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-green-100 text-green-600 flex items-center justify-center shadow-sm">
                    <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-3xl font-serif font-bold text-slate-900">Elite flyer Ready</h2>
                  <p className="text-slate-500">Your professional design is synthesized and ready for download.</p>
                </div>
            </div>

            <div className="relative group p-1 bg-gradient-to-br from-primary via-blue-50 to-amber-200 rounded-[3rem] shadow-2xl overflow-hidden shadow-primary/20">
                <div className="absolute inset-0 bg-white/40 backdrop-blur-3xl" />
                <div className="relative bg-white rounded-[2.8rem] overflow-hidden p-6">
                    <img 
                        src={data.result_url} 
                        alt="Generated Flyer" 
                        className="w-full rounded-[2rem] shadow-lg border border-slate-100" 
                    />
                </div>
                
                {/* Floating Action Bar */}
                <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex gap-4 px-6 py-4 bg-white/90 backdrop-blur-xl border border-white rounded-full shadow-2xl">
                    <a href={data.result_url} download target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                        <Button className="rounded-full px-8 py-6 h-auto bg-primary hover:bg-slate-900 text-white shadow-lg transition-all flex items-center gap-2 group">
                            <Download className="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
                            Download HD (PNG)
                        </Button>
                    </a>
                    <Button variant="ghost" className="rounded-full px-6 py-6 h-auto font-bold border border-slate-200 hover:bg-slate-50 transition-all flex items-center gap-2" onClick={() => setShowResult(false)}>
                        Create Another
                    </Button>
                </div>
            </div>
            
            <div className="mt-12 p-8 rounded-3xl bg-amber-50 border border-amber-100 flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                    <Sparkles className="w-5 h-5" />
                </div>
                <div>
                    <h4 className="font-bold text-amber-900">Pro Tip</h4>
                    <p className="text-amber-800/70 text-sm mt-1">
                        For even better results next time, try uploading high-resolution portraits with clear lighting. Our multimodal fusion engine thrives on detailed subject images.
                    </p>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
