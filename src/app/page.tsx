import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Layout, Zap, ArrowRight, MousePointerClick } from "lucide-react";

// Force dynamic rendering so deleted templates are never served from cache
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function Home() {
  const supabase = await createClient();
  const { data: templates } = await supabase
    .from("templates")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <main className="min-h-screen bg-background selection:bg-primary/20">
      {/* Premium Hero Section */}
      <div className="relative overflow-hidden pt-24 pb-32">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.1),transparent)]" />
        <div className="container relative z-10 mx-auto px-4 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-8 border border-primary/20 backdrop-blur-sm animate-fade-in shadow-sm">
                <Sparkles className="w-3 h-3" />
                Next Generation AI Design Platform
            </div>
            
            <h1 className="text-6xl md:text-8xl font-serif text-slate-900 mb-6 drop-shadow-sm tracking-tight">
                Luxe<span className="text-primary italic">flyer</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-slate-600 max-w-2xl mx-auto mb-12 leading-relaxed">
                Transform your brand with professional AI-powered flyers. 
                Upload a portrait, choose a style, and let the future of design begin.
            </p>

            <div className="flex flex-wrap justify-center gap-6 mb-20">
                <Link href="/admin">
                    <button className="px-8 py-4 bg-primary text-white rounded-full font-semibold hover:bg-primary/90 transition-all shadow-lg hover:shadow-primary/25 flex items-center gap-2 group">
                        Create Your Own Template
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                </Link>
                <div className="px-8 py-4 bg-white/50 backdrop-blur-md border border-slate-200 rounded-full font-semibold text-slate-700 flex items-center gap-3">
                   <div className="flex -space-x-2">
                        {[1,2,3].map(i => <div key={i} className="w-8 h-8 rounded-full bg-slate-300 ring-2 ring-white" />)}
                   </div>
                   <span className="text-sm">Trusted by 10k+ Creators</span>
                </div>
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto py-12">
                <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
                        <Layout className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-serif font-bold mb-3">Premium Layouts</h3>
                    <p className="text-slate-500">Industry-standard designs crafted by AI and optimized for elite branding.</p>
                </div>
                <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                    <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600 mb-6 group-hover:scale-110 transition-transform">
                        <Zap className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-serif font-bold mb-3">Instant Result</h3>
                    <p className="text-slate-500">Wait seconds, not hours. Our multimodal fusion engine delivers HD flyers instantly.</p>
                </div>
                <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 mb-6 group-hover:scale-110 transition-transform">
                        <MousePointerClick className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-serif font-bold mb-3">Fully Dynamic</h3>
                    <p className="text-slate-500">Customize every detail through our intuitive template interface without any design skills.</p>
                </div>
            </div>
        </div>
      </div>

      {/* Main Content Gallery */}
      <div className="container mx-auto px-4 pb-32">
        <div className="flex items-center justify-between mb-12 border-b border-slate-200 pb-8">
            <div>
                <h2 className="text-3xl font-serif font-bold text-slate-900">Elite Collections</h2>
                <p className="text-slate-500 mt-1">Explore our exclusive library of professionally designed templates</p>
            </div>
            <div className="hidden md:flex gap-4">
                <span className="px-4 py-2 rounded-full border border-slate-200 hover:border-primary/50 cursor-pointer transition-colors hover:text-primary">All</span>
                <span className="px-4 py-2 rounded-full border border-slate-200 hover:border-primary/50 cursor-pointer transition-colors hover:text-primary">Corporate</span>
                <span className="px-4 py-2 rounded-full border border-slate-200 hover:border-primary/50 cursor-pointer transition-colors hover:text-primary">Luxury</span>
                <span className="px-4 py-2 rounded-full border border-slate-200 hover:border-primary/50 cursor-pointer transition-colors hover:text-primary">Events</span>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {templates?.map((template) => (
            <Link href={`/template/${template.id}`} key={template.id} className="group">
                <Card className="rounded-3xl border-0 bg-white hover:shadow-2xl transition-all duration-500 overflow-hidden shadow-sm hover:-translate-y-2">
                {template.thumbnail_url && (
                    <div className="relative aspect-[4/5] w-full overflow-hidden">
                        <img 
                            src={template.thumbnail_url} 
                            alt={template.title} 
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute top-4 right-4 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                             <div className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-bold text-slate-900 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-primary" />
                                Premium
                             </div>
                        </div>
                    </div>
                )}
                <CardHeader className="pt-8">
                    <CardTitle className="text-2xl font-serif font-bold group-hover:text-primary transition-colors pr-8">
                        {template.title}
                        <ArrowRight className="absolute right-8 top-[33px] w-5 h-5 -translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all text-primary" />
                    </CardTitle>
                </CardHeader>
                <CardContent className="pb-8">
                    <span className="inline-block px-4 py-1.5 bg-slate-50 text-slate-600 text-sm rounded-full font-medium border border-slate-100">
                    {template.category}
                    </span>
                </CardContent>
                </Card>
            </Link>
            ))}
            
            {(!templates || templates.length === 0) && (
            <div className="col-span-full text-center py-32 rounded-3xl bg-white border border-dashed border-slate-300">
                <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 mx-auto mb-6">
                    <Layout className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-serif font-bold text-slate-900 mb-2">No templates found</h3>
                <p className="text-slate-500 mb-10 max-w-xs mx-auto">Get started by creating your first professional design template.</p>
                <Link href="/admin">
                <button className="px-8 py-3 bg-primary text-white rounded-full font-semibold hover:bg-primary/90 transition-all shadow-md">
                    Go to Admin Dashboard
                </button>
                </Link>
            </div>
            )}
        </div>
      </div>
    </main>
  );
}
