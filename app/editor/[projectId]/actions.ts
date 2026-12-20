"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateWebsiteConfig } from "@/lib/website-config";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function saveWebsiteConfig(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const projectPath = `/editor/${encodeURIComponent(projectId)}`;
  if (!uuidPattern.test(projectId)) redirect("/dashboard?error=project");

  const rawConfig = formData.get("websiteConfig");
  if (typeof rawConfig !== "string" || rawConfig.length > 500_000) redirect(`${projectPath}?error=validation`);
  let parsedConfig: unknown;
  try {
    parsedConfig = JSON.parse(rawConfig);
  } catch {
    redirect(`${projectPath}?error=validation`);
  }
  const config = validateWebsiteConfig(parsedConfig);
  if (!config) redirect(`${projectPath}?error=validation`);

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (projectError) {
    console.error("Unable to verify project ownership:", projectError.message);
    redirect(`${projectPath}?error=save`);
  }
  if (!project) redirect(`${projectPath}?error=project`);

  const { error } = await supabase
    .from("website_configurations")
    .upsert({ project_id: project.id, config }, { onConflict: "project_id" });
  if (error) {
    console.error("Unable to save website configuration:", error.message);
    redirect(`${projectPath}?error=save`);
  }

  revalidatePath("/dashboard");
  revalidatePath(projectPath);
  redirect(`${projectPath}?saved=1`);
}
