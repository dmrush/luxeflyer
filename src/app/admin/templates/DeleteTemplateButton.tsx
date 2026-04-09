"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface DeleteTemplateButtonProps {
  templateId: string;
  templateTitle: string;
  onSuccess?: () => void;
}

export function DeleteTemplateButton({ templateId, templateTitle, onSuccess }: DeleteTemplateButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${templateTitle}"? This cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/templates/${templateId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete template");
      }

      toast.success("Template deleted successfully");
      
      if (onSuccess) {
        onSuccess();
      } else {
        router.refresh(); // Default behavior: refresh current page
      }
    } catch (error: any) {
      console.error("Delete error:", error);
      toast.error(error.message || "An unexpected error occurred");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Button
      variant="destructive"
      size="icon"
      onClick={handleDelete}
      disabled={isDeleting}
      title="Delete Template"
    >
      {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
    </Button>
  );
}
