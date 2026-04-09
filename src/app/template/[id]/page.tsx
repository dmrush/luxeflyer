import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { GenerateForm } from "./GenerateForm";
import { Sparkles, Calendar, User, Layout, ArrowLeft } from "lucide-react";
import Link from "next/link";

// Force dynamic rendering so deleted templates correctly 404
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const supabase = await createClient();
  const { data: template } = await supabase
    .from("templates")
    .select("*")
    .eq("id", resolvedParams.id)
    .single();

  if (!template) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 selection:bg-primary/20">
      <div className="container mx-auto py-12 px-4 max-w-6xl">
        <Link href="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-primary transition-colors mb-12 group">
            <div className="p-2 rounded-full border border-slate-200 group-hover:border-primary/50 group-hover:bg-primary/5 transition-all">
                <ArrowLeft className="w-4 h-4" />
            </div>
            <span className="font-medium">Back to Collections</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
            {/* Left Column: Preview */}
            <div className="relative group">
                <div className="absolute inset-0 bg-primary/20 rounded-[3rem] blur-3xl opacity-0 group-hover:opacity-30 transition-opacity" />
                <div className="relative rounded-[2.5rem] overflow-hidden border border-white shadow-2xl bg-white p-4">
                    {template.thumbnail_url ? (
                        <img 
                          src={template.thumbnail_url} 
                          alt={template.title} 
                          className="w-full aspect-[4/5] object-cover rounded-[1.8rem] shadow-sm shadow-inner"
                        />
                    ) : (
                        <div className="w-full aspect-[4/5] bg-slate-100 rounded-[1.8rem] flex items-center justify-center text-slate-400">
                            <Layout className="w-16 h-16" />
                        </div>
                    )}
                </div>
                
                <div className="mt-8 flex justify-center gap-6">
                    <div className="text-center">
                        <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-primary mb-2 mx-auto">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">AI Optimized</span>
                    </div>
                    <div className="text-center">
                        <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-blue-600 mb-2 mx-auto">
                            <Layout className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">HD Result</span>
                    </div>
                </div>
            </div>

            {/* Right Column: Form */}
            <div className="lg:pt-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-200/50 text-slate-600 text-xs font-bold mb-6 border border-white/50 backdrop-blur-sm self-start">
                    <Sparkles className="w-3 h-3 text-primary" />
                    Premium Multimodal Design
                </div>
                
                <h1 className="text-5xl font-serif text-slate-900 mb-4 tracking-tight leading-tight">
                    {template.title}
                </h1>
                
                <p className="text-lg text-slate-600 mb-8 max-w-lg">
                    Customize this elite design template using our multimodal AI fusion engine. 
                    Upload your details and see the magic happen instantly.
                </p>

                <div className="flex gap-4 mb-12">
                   <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm text-sm font-semibold flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        Added {new Date(template.created_at).toLocaleDateString()}
                   </div>
                   <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm text-sm font-semibold flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" />
                        1.2k Uses
                   </div>
                </div>

                <div className="h-px bg-gradient-to-r from-slate-200 via-transparent to-transparent mb-12" />

                <GenerateForm template={template} />
            </div>
        </div>
      </div>
    </div>
  );
}
