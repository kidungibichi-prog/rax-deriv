import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { io } from "next/cache";
import WebsiteEditor from "./website-editor";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { defaultWebsiteConfig, parseWebsiteConfig } from "@/lib/website-config";

type EditorPageProps = {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
};

export default function EditorPage(props: EditorPageProps) {
  if (!isSupabaseConfigured()) redirect("/dashboard");

  return (
    <Suspense fallback={<main className="editor-shell"><div className="editor-topbar">Loading editor…</div></main>}>
      <EditorWorkspace {...props} />
    </Suspense>
  );
}

async function EditorWorkspace({ params, searchParams }: EditorPageProps) {
  await io();
  const { projectId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) notFound();

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,name")
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (projectError || !project) notFound();

  const { data: websiteConfiguration, error: configurationError } = await supabase
    .from("website_configurations")
    .select("config")
    .eq("project_id", projectId)
    .maybeSingle();
  const search = await searchParams;

  return (
    <WebsiteEditor
      projectId={project.id}
      projectName={project.name}
      initialConfig={configurationError ? defaultWebsiteConfig : parseWebsiteConfig(websiteConfiguration?.config)}
      hasSavedConfig={Boolean(websiteConfiguration)}
      saved={search.saved === "1"}
      error={configurationError ? "load" : search.error}
    />
  );
}
