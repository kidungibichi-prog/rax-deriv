"use client";

import { useState } from "react";
import type { WebsiteConfig } from "@/lib/website-config";
import { saveWebsiteConfig } from "./actions";

type Props = {
  projectId: string;
  projectName: string;
  initialConfig: WebsiteConfig;
  hasSavedConfig: boolean;
  error?: string;
};

export default function WebsiteEditor({ projectId, projectName, initialConfig, hasSavedConfig, error }: Props) {
  const [config, setConfig] = useState(initialConfig);
  const [preview, setPreview] = useState<"desktop" | "mobile">("desktop");
  const field = (name: keyof WebsiteConfig) => ({
    value: config[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setConfig({ ...config, [name]: event.target.value }),
  });

  return (
    <main className="editor-shell">
      <header className="editor-topbar">
        <a className="brand" href="/dashboard"><span className="brand-mark"><span>R</span></span><span>RAX BUILDER</span></a>
        <div className="editor-project">{projectName} <span>·</span> Editor</div>
        <a className="btn btn-ghost" href="/dashboard">Back to dashboard</a>
      </header>
      <div className="editor-layout">
        <aside className="editor-panel">
          <div className="eyebrow">Website settings</div>
          <h1>Customize your brand</h1>
          <p>Changes are private to this project and saved to your Supabase workspace.</p>
          <form action={saveWebsiteConfig}>
            <input type="hidden" name="projectId" value={projectId} />
            <div className="field"><label htmlFor="brandName">Brand name</label><input id="brandName" name="brandName" maxLength={60} required {...field("brandName")} /></div>
            <div className="field"><label htmlFor="headline">Hero headline</label><input id="headline" name="headline" maxLength={120} required {...field("headline")} /></div>
            <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" maxLength={500} rows={4} {...field("description")} /></div>
            <div className="field color-field"><label htmlFor="primaryColor">Primary colour</label><input id="primaryColor" name="primaryColor" type="color" {...field("primaryColor")} /></div>
            {hasSavedConfig && <p role="status" className="auth-message">Saved configuration loaded from this project.</p>}
            {error && <p role="alert" className="auth-message auth-error">{error === "validation" ? "Check the field lengths and colour value, then try again." : error === "load" ? "We could not load the saved settings. You can try saving the defaults or return later." : "We could not save your changes. Check the Supabase project configuration and try again."}</p>}
            <button type="submit" className="btn btn-primary">Save changes</button>
          </form>
        </aside>
        <section className="editor-preview-area">
          <div className="preview-toolbar"><strong>Live preview</strong><div><button type="button" className={preview==="desktop"?"selected":""} onClick={()=>setPreview("desktop")}>Desktop</button><button type="button" className={preview==="mobile"?"selected":""} onClick={()=>setPreview("mobile")}>Mobile</button></div></div>
          <div className="preview-stage">
            <div className={`website-preview ${preview}`} style={{"--preview-primary":config.primaryColor} as React.CSSProperties}>
              <header><strong>{config.brandName}</strong><nav><span>Markets</span><span>About</span><button>Connect account</button></nav></header>
              <div className="website-hero"><span className="eyebrow">Independent trading community</span><h2>{config.headline}</h2><p>{config.description}</p><button>Explore platform</button></div>
              <div className="preview-cards"><article><b>Built for your brand</b><span>Customize the message and visual identity.</span></article><article><b>Responsive design</b><span>Designed to adapt across screens.</span></article></div>
              <footer>Independent third-party service. Not affiliated with Deriv.</footer>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
