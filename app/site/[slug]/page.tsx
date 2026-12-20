import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseWebsiteConfig } from "@/lib/website-config";
import WebsitePreview from "@/app/editor/[projectId]/website-preview";

type PublicSiteProps = {
  params: Promise<{ slug: string }>;
};

async function getPublicSite(slug: string) {
  await io();
  const supabase = await createClient();
  const { data: published, error: publishedError } = await supabase
    .from("published_website_configurations")
    .select("project_id,slug,project_name,published_config,published_at,published_version")
    .eq("slug", slug)
    .maybeSingle();
  if (publishedError || !published?.published_config) return null;

  return {
    project: {
      id: published.project_id,
      name: published.project_name,
      slug: published.slug,
    },
    config: parseWebsiteConfig(published.published_config),
  };
}

export async function generateMetadata({ params }: PublicSiteProps): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublicSite(slug);
  if (!site) return { title: "Website not found" };

  return {
    title: `${site.config.brandName} | ${site.project.name}`,
    description: site.config.description.slice(0, 160),
    robots: { index: true, follow: true },
  };
}

export default function PublicSite(props: PublicSiteProps) {
  return (
    <Suspense fallback={<main className="public-site-loading" aria-busy="true">Loading website…</main>}>
      <PublicSiteContent {...props} />
    </Suspense>
  );
}

async function PublicSiteContent({ params }: PublicSiteProps) {
  const { slug } = await params;
  const site = await getPublicSite(slug);
  if (!site) notFound();

  return (
    <main className="public-site">
      <WebsitePreview config={site.config} />
    </main>
  );
}
