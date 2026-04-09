import { TemplateForm } from './TemplateForm';
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AdminPage() {
  return (
    <div className="container mx-auto py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-serif text-slate-900">Admin Dashboard</h1>
        <Link href="/admin/templates">
          <Button variant="outline">Manage Templates</Button>
        </Link>
      </div>
      <TemplateForm />
    </div>
  );
}
