"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizeCustomDomain } from "@/lib/custom-domains";
import { getDomainProvider } from "@/lib/domain-provider";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getAuthenticatedOwner(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

export async function addCustomDomain(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "").trim();
  const hostname = normalizeCustomDomain(formData.get("hostname"));
  if (!uuidPattern.test(projectId)) redirect("/domains?error=project");
  if (!hostname) redirect(`/domains?project=${projectId}&error=domain-invalid`);

  const supabase = await createClient();
  const user = await getAuthenticatedOwner(supabase);
  if (!user) redirect("/login");

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,status")
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (projectError || !project) redirect("/domains?error=domain-owner");
  if (project.status !== "published") redirect(`/domains?project=${projectId}&error=domain-publish`);

  const { data: existing } = await supabase
    .from("domains")
    .select("id")
    .eq("hostname", hostname)
    .is("removed_at", null)
    .maybeSingle();
  if (existing) redirect(`/domains?project=${projectId}&error=domain-duplicate`);

  const verificationToken = `rax-${randomBytes(24).toString("hex")}`;
  const provider = getDomainProvider();
  const registration = await provider.register(hostname, verificationToken);
  const txtChallenge = registration.dnsRecords.find((record) => record.type === "TXT");
  const storedVerificationToken = txtChallenge?.value || verificationToken;

  const { error } = await supabase.from("domains").insert({
    project_id: project.id,
    hostname,
    status: registration.error ? "failed" : "awaiting_dns",
    verification_token: storedVerificationToken,
    dns_cname_target: registration.dnsCnameTarget,
    provider: provider.name,
    provider_domain_id: registration.providerDomainId,
    ssl_status: "pending",
    is_primary: false,
    error: registration.error,
  });
  if (error) {
    if (error.code === "23505") redirect(`/domains?project=${projectId}&error=domain-duplicate`);
    redirect(`/domains?project=${projectId}&error=domain-save`);
  }

  revalidatePath("/domains");
  revalidatePath("/dashboard");
  redirect(`/domains?project=${projectId}&success=domain-added`);
}

export async function retryDomainVerification(formData: FormData) {
  const domainId = String(formData.get("domainId") ?? "").trim();
  if (!uuidPattern.test(domainId)) redirect("/domains?error=domain");

  const supabase = await createClient();
  const user = await getAuthenticatedOwner(supabase);
  if (!user) redirect("/login");

  const { data: domain, error: domainError } = await supabase
    .from("domains")
    .select("id,project_id,hostname,verification_token,status,provider")
    .eq("id", domainId)
    .maybeSingle();
  if (domainError || !domain) redirect("/domains?error=domain-owner");

  const { data: project } = await supabase
    .from("projects")
    .select("id,status")
    .eq("id", domain.project_id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!project) redirect("/domains?error=domain-owner");
  if (project.status !== "published") redirect(`/domains?project=${project.id}&error=domain-publish`);

  await supabase
    .from("domains")
    .update({ status: "verifying", error: null, last_checked_at: new Date().toISOString() })
    .eq("id", domain.id);

  const provider = getDomainProvider();
  const check = await provider.check(domain.hostname, domain.verification_token ?? "");

  if (!check.dnsVerified) {
    await supabase
      .from("domains")
      .update({
        status: "failed",
        ssl_status: "pending",
        error: check.error,
        last_checked_at: new Date().toISOString(),
      })
      .eq("id", domain.id);
  } else {
    const verifiedStatus = check.sslStatus === "active" ? "active" : "ssl_provisioning";
    await supabase
      .from("domains")
      .update({
        verified: true,
        verified_at: new Date().toISOString(),
        status: verifiedStatus,
        ssl_status: check.sslStatus,
        error: check.error,
        last_checked_at: new Date().toISOString(),
      })
      .eq("id", domain.id);
  }

  revalidatePath("/domains");
  revalidatePath("/dashboard");
  redirect(`/domains?project=${project.id}&success=domain-checked`);
}

export async function setPrimaryDomain(formData: FormData) {
  const domainId = String(formData.get("domainId") ?? "").trim();
  if (!uuidPattern.test(domainId)) redirect("/domains?error=domain");

  const supabase = await createClient();
  const user = await getAuthenticatedOwner(supabase);
  if (!user) redirect("/login");

  const { data: domain } = await supabase
    .from("domains")
    .select("id,project_id,status,ssl_status")
    .eq("id", domainId)
    .maybeSingle();
  if (!domain) redirect("/domains?error=domain-owner");

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", domain.project_id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!project) redirect("/domains?error=domain-owner");
  if (domain.status !== "active" || domain.ssl_status !== "active") {
    redirect(`/domains?project=${project.id}&error=domain-not-active`);
  }

  await supabase
    .from("domains")
    .update({ is_primary: false })
    .eq("project_id", project.id)
    .is("removed_at", null);
  await supabase
    .from("domains")
    .update({ is_primary: true })
    .eq("id", domain.id);

  revalidatePath("/domains");
  revalidatePath("/dashboard");
  redirect(`/domains?project=${project.id}&success=domain-primary`);
}

export async function removeCustomDomain(formData: FormData) {
  const domainId = String(formData.get("domainId") ?? "").trim();
  if (!uuidPattern.test(domainId)) redirect("/domains?error=domain");

  const supabase = await createClient();
  const user = await getAuthenticatedOwner(supabase);
  if (!user) redirect("/login");

  const { data: domain } = await supabase
    .from("domains")
    .select("id,project_id,provider_domain_id")
    .eq("id", domainId)
    .maybeSingle();
  if (!domain) redirect("/domains?error=domain-owner");

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", domain.project_id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!project) redirect("/domains?error=domain-owner");

  const provider = getDomainProvider();
  const removal = await provider.remove(domain.provider_domain_id);
  if (removal.error) {
    await supabase
      .from("domains")
      .update({
        status: "failed",
        error: removal.error,
        updated_at: new Date().toISOString(),
      })
      .eq("id", domain.id);
    revalidatePath("/domains");
    redirect(`/domains?project=${project.id}&error=domain-remove`);
  }

  await supabase
    .from("domains")
    .update({
      status: "removed",
      ssl_status: "not_required",
      is_primary: false,
      removed_at: new Date().toISOString(),
      error: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", domain.id);

  revalidatePath("/domains");
  revalidatePath("/dashboard");
  redirect(`/domains?project=${project.id}&success=domain-removed`);
}
