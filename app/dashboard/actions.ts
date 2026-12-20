"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateWebsiteConfig } from "@/lib/website-config";

export async function createProject(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (name.length < 2 || name.length > 60) {
    redirect("/dashboard?error=project-name");
  }
  if (description.length > 500) {
    redirect("/dashboard?error=project-description");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const baseSlug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "website";
  const slug = `${baseSlug}-${randomUUID().slice(0, 8)}`;

  const { error } = await supabase.from("projects").insert({
    owner_id: user.id,
    name,
    description,
    slug,
  });

  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function updateProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    redirect("/dashboard?error=project");
  }
  if (name.length < 2 || name.length > 60) {
    redirect("/dashboard?error=project-name");
  }
  if (description.length > 500) {
    redirect("/dashboard?error=project-description");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { data, error } = await supabase
    .from("projects")
    .update({ name, description })
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Unable to update project:", error.message);
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }
  if (!data) {
    redirect("/dashboard?error=project-not-found");
  }

  revalidatePath("/dashboard");
  revalidatePath(`/editor/${projectId}`);
  redirect("/dashboard?success=project-updated");
}

export async function deleteProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    redirect("/dashboard?error=project");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Unable to delete project:", error.message);
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }
  if (!data) {
    redirect("/dashboard?error=project-not-found");
  }

  revalidatePath("/dashboard");
  redirect("/dashboard?success=project-deleted");
}

export async function publishProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    redirect("/dashboard?error=project");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,slug")
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (projectError || !project) redirect("/dashboard?error=project-not-found");

  const { data: saved, error: configError } = await supabase
    .from("website_configurations")
    .select("config,published_version")
    .eq("project_id", project.id)
    .maybeSingle();
  if (configError) {
    await supabase.from("deployments").insert({
      project_id: project.id,
      status: "failed",
      error: "Unable to load the saved website configuration.",
    });
    redirect("/dashboard?error=publish-load");
  }
  if (!saved) redirect("/dashboard?error=publish-unsaved");

  const config = validateWebsiteConfig(saved.config);
  if (!config) {
    await supabase.from("deployments").insert({
      project_id: project.id,
      status: "failed",
      error: "The saved website configuration is invalid.",
    });
    redirect("/dashboard?error=publish-validation");
  }

  const publishedVersion = (saved.published_version ?? 0) + 1;
  const publishedAt = new Date().toISOString();
  const { error: snapshotError } = await supabase
    .from("website_configurations")
    .update({
      published_config: config,
      published_at: publishedAt,
      published_version: publishedVersion,
    })
    .eq("project_id", project.id);
  if (snapshotError) {
    await supabase.from("deployments").insert({
      project_id: project.id,
      status: "failed",
      error: "Unable to create the published configuration snapshot.",
    });
    redirect("/dashboard?error=publish-snapshot");
  }

  const { error: statusError } = await supabase
    .from("projects")
    .update({ status: "published" })
    .eq("id", project.id)
    .eq("owner_id", user.id);
  if (statusError) {
    await supabase.from("deployments").insert({
      project_id: project.id,
      status: "failed",
      error: "Unable to update the website publication status.",
    });
    redirect("/dashboard?error=publish-status");
  }

  const publicUrl = `/site/${project.slug}`;
  const { error: deploymentError } = await supabase.from("deployments").insert({
    project_id: project.id,
    status: "published",
    url: publicUrl,
  });
  if (deploymentError) {
    redirect("/dashboard?error=publish-record");
  }

  revalidatePath("/dashboard");
  revalidatePath(`/site/${project.slug}`);
  redirect("/dashboard?success=website-published");
}

export async function unpublishProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    redirect("/dashboard?error=project");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,slug")
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (projectError || !project) redirect("/dashboard?error=project-not-found");

  const { error: statusError } = await supabase
    .from("projects")
    .update({ status: "draft" })
    .eq("id", project.id)
    .eq("owner_id", user.id);
  if (statusError) redirect("/dashboard?error=unpublish-status");

  await supabase.from("deployments").insert({
    project_id: project.id,
    status: "unpublished",
    url: `/site/${project.slug}`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/site/${project.slug}`);
  redirect("/dashboard?success=website-unpublished");
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  redirect("/login");
}
