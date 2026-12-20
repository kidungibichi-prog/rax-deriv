import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import DerivMarketData from "./deriv-market-data";
import { createProject, signOut } from "./actions";
import ProjectActions from "./project-actions";

type DashboardProps = {
  searchParams: Promise<{ auth?: string; error?: string; success?: string }>;
};

export default function Dashboard({ searchParams }: DashboardProps) {
  if (!isSupabaseConfigured()) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="eyebrow">Supabase setup required</div>
          <h1>Connect your workspace</h1>
          <p style={{ color: "#929daf", lineHeight: 1.7 }}>
            Authentication and private project storage are disabled until this app is connected to a Supabase project.
            Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>,
            apply the migrations, then restart the app.
          </p>
          <Link className="btn btn-primary" href="/login">Go to sign in</Link>
        </section>
      </main>
    );
  }

  return (
    <Suspense fallback={<main className="auth-page"><section className="auth-card">Loading your workspace…</section></main>}>
      <DashboardWorkspace searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardWorkspace({ searchParams }: DashboardProps) {
  await io();
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const [{ data: projects, error: projectsError }, { data: subscription, error: subscriptionError }, { data: deployments, error: deploymentsError }] = await Promise.all([
    supabase
      .from("projects")
      .select("id,name,description,status,slug,created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("subscriptions")
      .select("plan_name")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("deployments")
      .select("project_id,status,url,error,created_at")
      .order("created_at", { ascending: false }),
  ]);
  const params = await searchParams;
  const projectList = projects ?? [];
  const publishedCount = projectList.filter((project) => project.status === "published").length;
  const draftCount = projectList.filter((project) => project.status === "draft").length;
  const latestDeploymentByProject = new Map();
  for (const deployment of deployments ?? []) {
    if (!latestDeploymentByProject.has(deployment.project_id)) {
      latestDeploymentByProject.set(deployment.project_id, deployment);
    }
  }

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <Link className="side-brand brand" href="/"><span className="brand-mark"><span>R</span></span><span className="brand-text">RAX</span></Link>
        <nav className="side-nav">
          {["Overview","My Websites","Create Website","AI Generator","Templates","Visual Editor","Deriv Integration","Payments","Analytics","Settings","Documentation"].map((item,i)=>{
            const href = i === 0 ? "/dashboard" : i === 1 ? "/dashboard#websites" : i === 2 ? "/dashboard#new-project" : i === 5 ? "/domains" : i === 6 ? "/dashboard#deriv-market-data" : undefined;
            const className = `side-link ${i===0?"active":""} ${href ? "" : "side-link-disabled"}`;
            return href
              ? <a className={className} href={href} key={item}><b>{["⌂","▦","+","✦","◫","✎","↔","$","⌁","⚙","?"][i]}</b><span>{item}</span></a>
              : <span aria-disabled="true" className={className} key={item} title="Not available yet"><b>{["⌂","▦","+","✦","◫","✎","↔","$","⌁","⚙","?"][i]}</b><span>{item}<small>Coming soon</small></span></span>;
          })}
        </nav>
      </aside>
      <div className="dashboard-main">
        <header className="topbar">
          <div><div style={{color:"#8791a5",fontSize:12}}>Workspace</div><strong>{user.user_metadata.full_name || user.email || "Your account"}</strong></div>
          <form action={signOut}><button className="btn btn-ghost" type="submit">Sign out</button></form>
        </header>
        {params.auth === "confirmed" && <p role="status" className="auth-message">Your email is confirmed and you’re signed in.</p>}
        {params.auth === "login" && <p role="status" className="auth-message">You’re signed in.</p>}
        {params.success === "project-updated" && <p role="status" className="auth-message">Project updated successfully.</p>}
        {params.success === "project-deleted" && <p role="status" className="auth-message">Project deleted successfully.</p>}
        {params.success === "website-published" && <p role="status" className="auth-message">Website published successfully.</p>}
        {params.success === "website-unpublished" && <p role="status" className="auth-message">Website unpublished successfully.</p>}
        {(projectsError || subscriptionError || deploymentsError) && <p className="auth-message auth-error" role="alert">Could not load all workspace data: {projectsError?.message ?? subscriptionError?.message ?? deploymentsError?.message}</p>}
        {params.error && <p className="auth-message auth-error" role="alert">
          {params.error === "project-name"
            ? "Project name must be between 2 and 60 characters."
            : params.error === "project-description"
              ? "Project description must be 500 characters or fewer."
              : params.error === "project-not-found"
                ? "This project was not found or is not owned by you."
                : params.error?.startsWith("publish")
                  ? "Publishing failed. Review the saved website and try again."
                : params.error === "unpublish-status"
                  ? "The website could not be unpublished."
                : params.error === "project"
                  ? "The project identifier is invalid."
                  : params.error}
        </p>}
        <div className="stats">
          <div className="stat"><div className="stat-label">Total websites</div><div className="stat-value">{projectList.length}</div></div>
          <div className="stat"><div className="stat-label">Published</div><div className="stat-value">{publishedCount}</div></div>
          <div className="stat"><div className="stat-label">Drafts</div><div className="stat-value">{draftCount}</div></div>
          <div className="stat"><div className="stat-label">Plan</div><div className="stat-value" style={{fontSize:20}}>{subscription?.plan_name ?? "Free"}</div></div>
        </div>
        <section className="projects" id="websites">
          <div className="projects-head"><strong>My websites</strong></div>
          <form action={createProject} className="project-create" id="new-project">
            <label htmlFor="project-name">Start a website</label>
            <input id="project-name" name="name" minLength={2} maxLength={60} placeholder="Give your website a name" required />
            <input name="description" maxLength={500} placeholder="Optional description" aria-label="Project description" />
            <button className="btn btn-primary" type="submit">+ Create website</button>
          </form>
          {projectsError ? (
            <p className="empty-state">Projects could not be loaded. Check the Supabase migration and project access policies.</p>
          ) : projectList.length === 0 ? (
            <p className="empty-state">No websites yet. Create your first project above.</p>
          ) : projectList.map((project)=>{
            const deployment = latestDeploymentByProject.get(project.id);
            const publicationStatus =
              deployment?.status === "failed"
                ? "Failed"
                : project.status === "published" && deployment?.status === "published"
                  ? "Published"
                  : deployment?.status === "unpublished"
                    ? "Unpublished"
                    : "Draft";
            return (
              <div className="project-row" key={project.id}>
                <div><strong>{project.name}</strong><div style={{color:"#737f94",marginTop:5,fontSize:11}}>Created {new Date(project.created_at).toLocaleDateString()}</div></div>
                <div><span className={`status ${publicationStatus !== "Published" ? "draft" : ""}`}>{publicationStatus}</span></div>
                <div className="project-links">
                  <Link className="btn btn-ghost" style={{padding:"8px 10px"}} href={`/editor/${project.id}`}>Editor</Link>
                  <Link className="btn btn-ghost" style={{padding:"8px 10px"}} href={`/domains?project=${project.id}`}>Domains</Link>
                </div>
                <ProjectActions
                  projectId={project.id}
                  projectName={project.name}
                  projectDescription={project.description ?? ""}
                  projectSlug={project.slug}
                  publicationStatus={publicationStatus}
                  publishedUrl={deployment?.url ?? (publicationStatus === "Published" ? `/site/${project.slug}` : "")}
                  publishedAt={deployment?.status === "published" ? deployment.created_at : null}
                  publishError={deployment?.status === "failed" ? deployment.error : null}
                />
              </div>
            );
          })}
        </section>
        <DerivMarketData />
      </div>
    </main>
  );
}
