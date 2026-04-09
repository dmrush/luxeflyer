import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { TemplateEditForm } from "./TemplateEditForm";

export default async function AdminTemplateEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-serif mb-6 text-slate-900">Edit Template</h1>
      <TemplateEditForm template={template} />
    </div>
  );
}

