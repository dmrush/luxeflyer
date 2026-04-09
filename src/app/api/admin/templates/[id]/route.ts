import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

// Use service role client for admin operations to bypass RLS
function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  console.log("[Admin API] Supabase URL available:", !!url);
  console.log("[Admin API] Service role key available:", !!key);
  console.log("[Admin API] Service role key prefix:", key?.substring(0, 20) + "...");

  if (!url || !key) {
    throw new Error("Missing Supabase environment variables for admin client");
  }

  return createClient(url, key);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log(`[Admin API] DELETE request for template: ${id}`);
    
    const supabase = createAdminClient();

    // 1. First, try a simple query to verify connectivity
    const { data: allTemplates, error: listError } = await supabase
      .from("templates")
      .select("id, title")
      .limit(5);
    
    console.log("[Admin API] Connection test - templates found:", allTemplates?.length, "error:", listError?.message);
    console.log("[Admin API] Template IDs in DB:", allTemplates?.map(t => t.id));

    // 2. Get template to find thumbnail path
    const { data: template, error: fetchError } = await supabase
      .from("templates")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    console.log("[Admin API] Fetch result - data:", template ? "found" : "null", "error:", fetchError?.message, "code:", fetchError?.code);

    if (fetchError) {
      console.error("[Admin API] Fetch error details:", JSON.stringify(fetchError));
      return NextResponse.json({ error: "Database error: " + fetchError.message }, { status: 500 });
    }

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    // 3. Delete thumbnail from storage if it exists
    if (template.thumbnail_url) {
      try {
        const url = new URL(template.thumbnail_url);
        const pathParts = url.pathname.split("/");
        const templatesIndex = pathParts.indexOf("templates");
        if (templatesIndex !== -1) {
          const filePath = pathParts.slice(templatesIndex + 1).join("/");
          console.log(`[Admin API] Deleting thumbnail: ${filePath}`);
          const { error: storageError } = await supabase.storage.from("templates").remove([filePath]);
          if (storageError) {
            console.warn("[Admin API] Storage delete warning:", storageError.message);
          }
        }
      } catch (e) {
        console.warn("[Admin API] Failed to parse thumbnail URL for deletion:", e);
      }
    }

    // 4. Delete from database
    const { error: deleteError, count } = await supabase
      .from("templates")
      .delete({ count: "exact" })
      .eq("id", id);

    console.log("[Admin API] Delete result - error:", deleteError?.message, "rows affected:", count);

    if (deleteError) {
      throw deleteError;
    }

    if (count === 0) {
      console.error("[Admin API] Delete affected 0 rows - RLS may be blocking");
      return NextResponse.json(
        { error: "Delete failed - no rows affected. Check database permissions." },
        { status: 500 }
      );
    }

    // 5. Revalidate paths to clear stale cache
    revalidatePath("/admin/templates");
    revalidatePath("/");

    console.log(`[Admin API] Template ${id} deleted successfully (${count} row(s) removed)`);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Admin API] Delete error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete template" },
      { status: 500 }
    );
  }
}
