"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function saveWebsiteConfig(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const projectPath = `/editor/${encodeURIComponent(projectId)}`;
  if (!uuidPattern.test(projectId)) redirect("/dashboard?error=project");

  const config = {
    brandName: String(formData.get("brandName") ?? "").trim(),
    headline: String(formData.get("headline") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    primaryColor: String(formData.get("primaryColor") ?? ""),
  };
  if (
    config.brandName.length < 2 || config.brandName.length > 60 ||
    config.headline.length < 2 || config.headline.length > 120 ||
    config.description.length > 500 ||
    !/^#[\da-f]{6}$/i.test(config.primaryColor)
  ) {
    redirect(`${projectPath}?error=validation`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { error } = await supabase
    .from("website_configurations")
    .upsert({ project_id: projectId, config }, { onConflict: "project_id" });
  if (error) {
    console.error("Unable to save website configuration:", error.message);
    redirect(`${projectPath}?error=save`);
  }

  revalidatePath("/dashboard");
  revalidatePath(projectPath);
  redirect(projectPath);
}
