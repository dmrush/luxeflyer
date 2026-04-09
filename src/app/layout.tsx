import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "LuxeFlyer - AI Design SaaS",
  description: "Generate professional flyers using AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b px-6 py-4 flex items-center justify-between">
          <a href="/" className="font-serif text-xl font-bold text-slate-900">LuxeFlyer</a>
          <nav className="space-x-4">
            <a href="/" className="text-sm font-medium hover:underline text-slate-600">Home</a>
            <a href="/admin/templates" className="text-sm font-medium hover:underline text-slate-600">Edit Templates</a>
            <a href="/admin" className="text-sm font-medium hover:underline text-slate-600">Create Template</a>
          </nav>
        </header>
        <main className="flex-1">
          {children}
        </main>
        <Toaster />
      </body>
    </html>
  );
}
