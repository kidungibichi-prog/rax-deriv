import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getVerificationHostname } from "@/lib/custom-domains";
import {
  addCustomDomain,
  retryDomainVerification,
  setPrimaryDomain,
} from "./actions";
import DomainCardActions from "./domain-card-actions";

type DomainsProps = {
  searchParams: Promise<{ project?: string; error?: string; success?: string }>;
};

export default function DomainsPage(props: DomainsProps) {
  if (!isSupabaseConfigured()) redirect("/dashboard");
  return (
    <Suspense fallback={<main className="auth-page"><section className="auth-card">Loading domains…</section></main>}>
      <DomainsWorkspace {...props} />
    </Suspense>
  );
}

async function DomainsWorkspace({ searchParams }: DomainsProps) {
  await io();
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  const params = await searchParams;

  const [{ data: projects, error: projectsError }, { data: domains, error: domainsError }] = await Promise.all([
    supabase
      .from("projects")
      .select("id,name,status,slug")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("domains")
      .select("id,project_id,hostname,status,verification_token,dns_cname_target,provider,ssl_status,is_primary,verified_at,last_checked_at,error,removed_at,created_at")
      .order("created_at", { ascending: false }),
  ]);

  const projectList = projects ?? [];
  const selectedProjectId = projectList.some((project) => project.id === params.project)
    ? params.project
    : projectList[0]?.id;
  const visibleDomains = (domains ?? []).filter((domain) =>
    !selectedProjectId || domain.project_id === selectedProjectId
  );

  const errorMessage =
    params.error === "domain-invalid" ? "Enter a valid public hostname, without a protocol or wildcard."
      : params.error === "domain-duplicate" ? "That hostname is already assigned to a website."
      : params.error === "domain-owner" ? "This project or domain is not owned by you."
      : params.error === "domain-publish" ? "Publish the website before adding a custom domain."
      : params.error === "domain-save" ? "The domain could not be saved."
      : params.error === "domain-not-active" ? "Set the primary domain only after DNS and HTTPS are active."
      : params.error === "domain" ? "The domain identifier is invalid."
      : params.error === "domain-remove" ? "The provider could not remove the domain. The domain remains connected and can be retried."
      : "";

  return (
    <main className="domain-page">
      <header className="domain-topbar">
        <Link className="brand" href="/dashboard"><span className="brand-mark"><span>R</span></span><span>RAX BUILDER</span></Link>
        <nav aria-label="Domain page navigation">
          <Link className="btn btn-ghost" href="/dashboard">Dashboard</Link>
        </nav>
      </header>

      <div className="domain-layout">
        <aside className="domain-sidebar">
          <div className="eyebrow">Custom domains</div>
          <h1>Connect a domain</h1>
          <p>Use DNS verification to prove ownership. Vercel is the provider adapter; live API actions require server-side Vercel credentials.</p>
          {projectsError && <p className="domain-alert error" role="alert">Projects could not be loaded.</p>}
          {domainsError && <p className="domain-alert error" role="alert">Domains could not be loaded.</p>}
          {errorMessage && <p className="domain-alert error" role="alert">{errorMessage}</p>}
          {params.success && (
            <p className="domain-alert success" role="status">
              {params.success === "domain-added" ? "Domain added. Configure its DNS records below."
                : params.success === "domain-checked" ? "Domain verification was checked."
                : params.success === "domain-primary" ? "Primary domain updated."
                : "Domain removed."}
            </p>
          )}

          {selectedProjectId && (
            <form action={addCustomDomain} className="domain-add-form">
              <input type="hidden" name="projectId" value={selectedProjectId} />
              <label htmlFor="domain-hostname">Domain hostname</label>
              <input id="domain-hostname" name="hostname" maxLength={253} placeholder="www.example.com" required />
              <button className="btn btn-primary" type="submit">Add domain</button>
            </form>
          )}
        </aside>

        <section className="domain-main">
          <div className="domain-project-picker">
            <label htmlFor="domain-project">Website</label>
            {projectList.length === 0 ? (
              <p className="domain-empty">Create a website before adding a custom domain.</p>
            ) : (
              <form action="/domains" method="get" className="domain-project-select">
                <select id="domain-project" name="project" defaultValue={selectedProjectId ?? ""}>
                  {projectList.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} · {project.status}
                    </option>
                  ))}
                </select>
                <button className="btn btn-ghost" type="submit">View</button>
              </form>
            )}
          </div>

          {visibleDomains.length === 0 ? (
            <div className="domain-empty-card">
              <div className="eyebrow">No domains</div>
              <h2>Add your first custom domain</h2>
              <p>Enter the exact public hostname you control. DNS verification will never be marked successful merely because it was submitted.</p>
            </div>
          ) : (
            <div className="domain-list">
              {visibleDomains.map((domain) => {
                const verificationHostname = getVerificationHostname(domain.hostname);
                const status = domain.status;
                const canActivate = status === "active" && domain.ssl_status === "active";
                return (
                  <article className="domain-card" key={domain.id}>
                    <div className="domain-card-heading">
                      <div>
                        <div className="domain-status-row">
                          <span className={`domain-status status-${status}`}>{status.replace("_", " ")}</span>
                          {domain.is_primary && <span className="domain-primary">Primary</span>}
                        </div>
                        <h2>{domain.hostname}</h2>
                      </div>
                      {domain.status !== "removed" && (
                        <DomainCardActions
                          domainId={domain.id}
                          hostname={domain.hostname}
                          verificationHostname={verificationHostname}
                          verificationToken={domain.verification_token ?? ""}
                        />
                      )}
                    </div>

                    {domain.error && <p className="domain-alert error" role="alert">{domain.error}</p>}

                    {domain.status !== "removed" && (
                      <div className="domain-dns">
                        <div>
                          <strong>TXT verification</strong>
                          <code>{verificationHostname}</code>
                        </div>
                        <div>
                          <strong>TXT value</strong>
                          <code>{domain.verification_token}</code>
                        </div>
                        <p>
                          Add the TXT record at the verification hostname, wait for DNS propagation, then retry verification.
                          A real provider can only activate SSL after DNS verification and HTTPS readiness are confirmed.
                        </p>
                      </div>
                    )}

                    <div className="domain-card-footer">
                      <div>
                        <span>SSL: <strong>{domain.ssl_status.replace("_", " ")}</strong></span>
                        {domain.last_checked_at && (
                          <small>Last checked {new Date(domain.last_checked_at).toLocaleString()}</small>
                        )}
                      </div>
                      {domain.status !== "removed" && (
                        <div className="domain-actions">
                          <form action={retryDomainVerification}>
                            <input type="hidden" name="domainId" value={domain.id} />
                            <button className="btn btn-ghost" type="submit">Retry verification</button>
                          </form>
                          {canActivate && (
                            <form action={setPrimaryDomain}>
                              <input type="hidden" name="domainId" value={domain.id} />
                              <button className="btn btn-primary" type="submit" disabled={domain.is_primary}>
                                {domain.is_primary ? "Primary domain" : "Set primary"}
                              </button>
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
