"use client";

import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plus, Trash2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DeleteTemplateButton } from "../DeleteTemplateButton";

const configSchema = z.object({
  key: z.string().min(1, "Key is required"),
  label: z.string().min(1, "Label is required"),
  type: z.enum(["text", "textarea", "number", "email", "image"]),
});

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  category: z.string().min(1, "Category is required"),
  master_json: z.string().refine((val) => {
    try {
      JSON.parse(val);
      return true;
    } catch {
      return false;
    }
  }, "Must be valid JSON"),
  config: z.array(configSchema).min(1, "At least one config field is required"),
  template_image: z.any().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type TemplateRecord = {
  id: string;
  title: string;
  category: string;
  thumbnail_url: string | null;
  master_json: unknown;
  config: unknown;
};

export function TemplateEditForm({ template }: { template: TemplateRecord }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingJson, setIsGeneratingJson] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: template.title,
      category: template.category,
      master_json: JSON.stringify(template.master_json ?? {}, null, 2),
      config: Array.isArray(template.config) ? (template.config as FormValues["config"]) : [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    name: "config",
    control,
  });

  const handleGenerateJson = async () => {
    const files = getValues("template_image");
    
    // Check if new file is selected, otherwise use existing thumbnail_url
    let imageToUpload: File | Blob | null = null;
    
    if (files && files.length > 0) {
      imageToUpload = files[0];
    } else if (template.thumbnail_url) {
      try {
        const res = await fetch(template.thumbnail_url);
        imageToUpload = await res.blob();
      } catch (err) {
        toast.error("Failed to fetch existing template image");
        return;
      }
    }

    if (!imageToUpload) {
      toast.error("Please upload an image or ensure an existing image is present");
      return;
    }

    setIsGeneratingJson(true);
    try {
      const formData = new FormData();
      formData.append("image", imageToUpload, "template_image.png");
      
      const res = await fetch("/api/admin/generate-json", {
        method: "POST",
        body: formData,
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      // format json to be readable
      let parsed = JSON.parse(data.json);
      setValue("master_json", JSON.stringify(parsed, null, 2), { shouldValidate: true });
      toast.success("JSON generated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to generate JSON");
    } finally {
      setIsGeneratingJson(false);
    }
  };

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      let templateImageUrl = template.thumbnail_url || "";

      const files = data.template_image as FileList | undefined;
      if (files && files.length > 0) {
        const file = files[0];
        const fileExt = file.name.split(".").pop();
        const fileName = `${template.id}_${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("templates")
          .upload(fileName, file, { upsert: true });

        if (uploadError) {
          throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage
          .from("templates")
          .getPublicUrl(fileName);

        templateImageUrl = publicUrlData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("templates")
        .update({
          title: data.title,
          category: data.category,
          thumbnail_url: templateImageUrl,
          master_json: JSON.parse(data.master_json),
          config: data.config,
        })
        .eq("id", template.id);

      if (updateError) {
        throw updateError;
      }

      toast.success("Template updated successfully!");
      router.refresh();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Something went wrong";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Update Template</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Link href="/admin/templates">
              <Button variant="outline">Back to templates</Button>
            </Link>
            <DeleteTemplateButton 
              templateId={template.id} 
              templateTitle={template.title} 
              onSuccess={() => router.push("/admin/templates")}
            />
          </div>
          {template.thumbnail_url ? (
            <img src={template.thumbnail_url} alt={template.title} className="h-16 w-24 object-cover rounded-md border" />
          ) : null}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" {...register("title")} />
              {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input id="category" {...register("category")} />
              {errors.category && <p className="text-sm text-red-500">{errors.category.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="template_image">Template Image (optional replacement)</Label>
            <Input id="template_image" type="file" accept="image/*" {...register("template_image")} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="master_json">Master JSON (Gemini Prompt)</Label>
              <Button type="button" variant="secondary" size="sm" onClick={handleGenerateJson} disabled={isGeneratingJson}>
                {isGeneratingJson ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                Auto-Generate from Image
              </Button>
            </div>
            <Textarea id="master_json" {...register("master_json")} className="font-mono h-56" />
            {errors.master_json && <p className="text-sm text-red-500">{errors.master_json.message}</p>}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Dynamic Fields Configuration</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ key: "", label: "", type: "text" })}
              >
                <Plus className="w-4 h-4 mr-2" /> Add Field
              </Button>
            </div>
            {errors.config && <p className="text-sm text-red-500">{errors.config.message}</p>}

            <div className="space-y-4">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-4 items-start">
                  <div className="flex-1 space-y-2">
                    <Input {...register(`config.${index}.key`)} placeholder="Key (e.g., name)" />
                    {errors.config?.[index]?.key && (
                      <p className="text-sm text-red-500">{errors.config[index].key?.message}</p>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <Input {...register(`config.${index}.label`)} placeholder="Label (e.g., Full Name)" />
                    {errors.config?.[index]?.label && (
                      <p className="text-sm text-red-500">{errors.config[index].label?.message}</p>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <select
                      {...register(`config.${index}.type`)}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="text">Text</option>
                      <option value="textarea">Textarea</option>
                      <option value="number">Number</option>
                      <option value="email">Email</option>
                      <option value="image">Image</option>
                    </select>
                  </div>
                  <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Save Changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
