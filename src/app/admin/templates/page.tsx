"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DeleteTemplateButton } from "./DeleteTemplateButton";
import { createClient } from "@/lib/supabase/client";

interface Template {
  id: string;
  title: string;
  category: string;
  thumbnail_url?: string;
}

export default function AdminTemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const supabase = await createClient();
        const { data } = await supabase
          .from("templates")
          .select("*")
          .order("created_at", { ascending: false });

        setTemplates(data || []);
      } catch (error) {
        console.error("Failed to load templates:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadTemplates();
  }, []);

  const handleDeleteSuccess = (templateId: string) => {
    setTemplates((prevTemplates) =>
      prevTemplates.filter((template) => template.id !== templateId)
    );
  };

  return (
    <div className="container mx-auto py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-serif text-slate-900">Templates</h1>
        <Link href="/admin">
          <Button>Create New</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates?.map((template) => (
          <Card key={template.id} className="overflow-hidden">
            {template.thumbnail_url ? (
              <img
                src={template.thumbnail_url}
                alt={template.title}
                className="w-full h-40 object-cover"
              />
            ) : null}
            <CardHeader>
              <CardTitle className="font-serif">{template.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <div className="text-sm text-muted-foreground">{template.category}</div>
              <div className="flex items-center gap-2">
                <Link href={`/admin/templates/${template.id}`}>
                  <Button variant="outline" size="sm">Edit</Button>
                </Link>
                <DeleteTemplateButton 
                  templateId={template.id} 
                  templateTitle={template.title}
                  onSuccess={() => handleDeleteSuccess(template.id)}
                />
              </div>
            </CardContent>
          </Card>
        ))}

        {(!templates || templates.length === 0) && (
          <div className="col-span-full text-center text-slate-500 py-12">
            {isLoading ? "Loading templates..." : "No templates yet."}
          </div>
        )}
      </div>
    </div>
  );
}
