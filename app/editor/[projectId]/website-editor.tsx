"use client";

import { useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import {
  createTemplateConfig,
  websiteSectionTypes,
  websiteTemplates,
  type SectionAlignment,
  type SectionSpacing,
  type WebsiteConfig,
  type WebsiteSection,
  type WebsiteSectionType,
  type WebsiteTemplateId,
} from "@/lib/website-config";
import { saveWebsiteConfig } from "./actions";
import WebsitePreview from "./website-preview";

type Props = {
  projectId: string;
  projectName: string;
  initialConfig: WebsiteConfig;
  hasSavedConfig: boolean;
  saved?: boolean;
  error?: string;
};

function SaveButton() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save website"}</button>;
}

function makeSectionId(type: WebsiteSectionType) {
  const unique = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${type}-${unique}`;
}

export default function WebsiteEditor({
  projectId,
  projectName,
  initialConfig,
  hasSavedConfig,
  saved = false,
  error,
}: Props) {
  const [config, setConfig] = useState(initialConfig);
  const [activeSectionId, setActiveSectionId] = useState(
    initialConfig.sections.find((section) => section.type === "hero")?.id ?? initialConfig.sections[0]?.id ?? "",
  );
  const [newSectionType, setNewSectionType] = useState<WebsiteSectionType>("features");
  const [preview, setPreview] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [dirty, setDirty] = useState(false);
  const [isTemplatePending, startTemplateTransition] = useTransition();
  const activeSection = config.sections.find((section) => section.id === activeSectionId);

  function updateSection(sectionId: string, updates: Partial<WebsiteSection>) {
    setConfig((current) => {
      const sections = current.sections.map((section) =>
        section.id === sectionId ? { ...section, ...updates } : section
      );
      const changed = sections.find((section) => section.id === sectionId);
      return {
        ...current,
        sections,
        brandName: changed?.type === "header" && updates.heading !== undefined ? updates.heading : current.brandName,
        headline: changed?.type === "hero" && updates.heading !== undefined ? updates.heading : current.headline,
        description: changed?.type === "hero" && updates.body !== undefined ? updates.body : current.description,
      };
    });
    setDirty(true);
  }

  function applyTemplate(templateId: WebsiteTemplateId) {
    if (templateId === config.templateId) return;
    if (dirty || hasSavedConfig) {
      const template = websiteTemplates.find((item) => item.id === templateId);
      if (!window.confirm(`Load "${template?.name}"? This replaces the current sections and unsaved edits.`)) return;
    }

    startTemplateTransition(() => {
      const next = createTemplateConfig(templateId);
      setConfig(next);
      setActiveSectionId(next.sections.find((section) => section.type === "hero")?.id ?? next.sections[0]?.id ?? "");
      setDirty(true);
    });
  }

  function addSection() {
    if (config.sections.length >= 30) return;
    const template = websiteTemplates.find((item) => item.id === config.templateId) ?? websiteTemplates[0];
    const source = websiteTemplates
      .map((item) => createTemplateConfig(item.id))
      .flatMap((item) => item.sections)
      .find((section) => section.type === newSectionType);
    if (!source) return;
    const section: WebsiteSection = {
      ...source,
      id: makeSectionId(newSectionType),
      backgroundColor: template.backgroundColor,
      textColor: template.textColor,
      items: [...source.items],
    };
    setConfig((current) => ({ ...current, sections: [...current.sections, section] }));
    setActiveSectionId(section.id);
    setDirty(true);
  }

  function removeSection(sectionId: string) {
    const currentIndex = config.sections.findIndex((section) => section.id === sectionId);
    const next = config.sections.filter((section) => section.id !== sectionId);
    setConfig((current) => ({ ...current, sections: next }));
    if (activeSectionId === sectionId) {
      setActiveSectionId(next[Math.max(0, currentIndex - 1)]?.id ?? next[0]?.id ?? "");
    }
    setDirty(true);
  }

  function moveSection(sectionId: string, direction: -1 | 1) {
    setConfig((current) => {
      const index = current.sections.findIndex((section) => section.id === sectionId);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.sections.length) return current;
      const sections = [...current.sections];
      [sections[index], sections[nextIndex]] = [sections[nextIndex], sections[index]];
      return { ...current, sections };
    });
    setDirty(true);
  }

  function updateBrandColor(primaryColor: string) {
    setConfig((current) => ({ ...current, primaryColor }));
    setDirty(true);
  }

  function updateBrandField(field: "brandName" | "headline" | "description", value: string) {
    setConfig((current) => {
      const sections = current.sections.map((section) => {
        if (field === "brandName" && (section.type === "header" || section.type === "footer")) {
          return { ...section, heading: value };
        }
        if (field === "headline" && section.type === "hero") {
          return { ...section, heading: value };
        }
        if (field === "description" && section.type === "hero") {
          return { ...section, body: value };
        }
        return section;
      });
      return { ...current, [field]: value, sections };
    });
    setDirty(true);
  }

  return (
    <main className="component-editor">
      <header className="component-editor-topbar">
        <a className="brand" href="/dashboard"><span className="brand-mark"><span>R</span></span><span>RAX BUILDER</span></a>
        <div className="component-editor-project" title={projectName}>{projectName}<span>·</span> Website editor</div>
        <a className="btn btn-ghost" href="/dashboard">Back to dashboard</a>
      </header>

      <div className="component-editor-layout">
        <aside className="component-editor-sidebar" aria-label="Website editor controls">
          <section className="editor-block">
            <div className="eyebrow">Template library</div>
            <h1>Choose a starting point</h1>
            <div className="template-picker">
              {websiteTemplates.map((template) => (
                <button
                  type="button"
                  key={template.id}
                  className={`template-choice ${config.templateId === template.id ? "selected" : ""}`}
                  onClick={() => applyTemplate(template.id)}
                  disabled={isTemplatePending}
                  aria-pressed={config.templateId === template.id}
                >
                  <span className={`template-swatch template-swatch-${template.id}`} aria-hidden="true" />
                  <span><strong>{template.name}</strong><small>{template.description}</small></span>
                </button>
              ))}
            </div>
          </section>

          <section className="editor-block section-manager">
            <div className="editor-block-heading">
              <div><div className="eyebrow">Page structure</div><h2>Sections <span>{config.sections.length}</span></h2></div>
            </div>
            {config.sections.length === 0 ? (
              <p className="editor-empty">No sections yet. Add one to start building your page.</p>
            ) : (
              <ol className="section-list">
                {config.sections.map((section, index) => {
                  const label = websiteSectionTypes.find((item) => item.type === section.type)?.label ?? section.type;
                  return (
                    <li key={section.id} className={section.id === activeSectionId ? "active" : ""}>
                      <button type="button" className="section-select" onClick={() => setActiveSectionId(section.id)} aria-current={section.id === activeSectionId ? "true" : undefined}>
                        <span className="section-order">{String(index + 1).padStart(2, "0")}</span>
                        <span className="section-name">{label}<small>{section.visible ? "Visible" : "Hidden"}</small></span>
                      </button>
                      <div className="section-reorder">
                        <button type="button" aria-label={`Move ${label} up`} onClick={() => moveSection(section.id, -1)} disabled={index === 0}>↑</button>
                        <button type="button" aria-label={`Move ${label} down`} onClick={() => moveSection(section.id, 1)} disabled={index === config.sections.length - 1}>↓</button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="section-add">
              <label htmlFor="add-section-type">Add component</label>
              <div>
                <select id="add-section-type" value={newSectionType} onChange={(event) => setNewSectionType(event.target.value as WebsiteSectionType)}>
                  {websiteSectionTypes.map((item) => <option key={item.type} value={item.type}>{item.label}</option>)}
                </select>
                <button className="btn btn-ghost" type="button" onClick={addSection} disabled={config.sections.length >= 30}>Add section</button>
              </div>
              {config.sections.length >= 30 && <small className="editor-help">A page can have up to 30 sections.</small>}
            </div>
          </section>

          {activeSection && (
            <section className="editor-block section-properties">
              <div className="eyebrow">Component settings</div>
              <h2>{websiteSectionTypes.find((item) => item.type === activeSection.type)?.label}</h2>
              <label className="visibility-toggle">
                <input type="checkbox" checked={activeSection.visible} onChange={(event) => updateSection(activeSection.id, { visible: event.target.checked })} />
                Show this section in the preview
              </label>
              <label className="editor-field">
                Heading
                <input maxLength={120} value={activeSection.heading} onChange={(event) => updateSection(activeSection.id, { heading: event.target.value })} />
              </label>
              {activeSection.type !== "header" && activeSection.type !== "footer" && (
                <label className="editor-field">
                  Description
                  <textarea rows={4} maxLength={1000} value={activeSection.body} onChange={(event) => updateSection(activeSection.id, { body: event.target.value })} />
                </label>
              )}
              {["hero", "about", "market-information", "features", "contact"].includes(activeSection.type) && (
                <label className="editor-field">
                  Image URL (HTTPS)
                  <input type="url" maxLength={1000} value={activeSection.imageUrl} placeholder="https://example.com/image.jpg" onChange={(event) => updateSection(activeSection.id, { imageUrl: event.target.value })} />
                </label>
              )}
              {activeSection.type !== "header" && activeSection.type !== "footer" && activeSection.type !== "market-symbols" && (
                <>
                  <label className="editor-field">
                    Button label
                    <input maxLength={80} value={activeSection.buttonLabel} onChange={(event) => updateSection(activeSection.id, { buttonLabel: event.target.value })} />
                  </label>
                  <label className="editor-field">
                    Button link
                    <input maxLength={300} value={activeSection.buttonHref} placeholder="https:// or #section" onChange={(event) => updateSection(activeSection.id, { buttonHref: event.target.value })} />
                  </label>
                </>
              )}
              <label className="editor-field">
                Items (one per line; FAQ answers use “question|answer”)
                <textarea rows={4} maxLength={3000} value={activeSection.items.join("\n")} onChange={(event) => updateSection(activeSection.id, { items: event.target.value.split("\n").slice(0, 12).map((item) => item.slice(0, 240)) })} />
              </label>
              <div className="editor-field-pair">
                <label className="editor-field">
                  Alignment
                  <select value={activeSection.alignment} onChange={(event) => updateSection(activeSection.id, { alignment: event.target.value as SectionAlignment })}>
                    <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                  </select>
                </label>
                <label className="editor-field">
                  Spacing
                  <select value={activeSection.spacing} onChange={(event) => updateSection(activeSection.id, { spacing: event.target.value as SectionSpacing })}>
                    <option value="compact">Compact</option><option value="standard">Standard</option><option value="spacious">Spacious</option>
                  </select>
                </label>
              </div>
              <div className="editor-field-pair">
                <label className="editor-field">
                  Background
                  <input type="color" value={activeSection.backgroundColor} onChange={(event) => updateSection(activeSection.id, { backgroundColor: event.target.value })} />
                </label>
                <label className="editor-field">
                  Text colour
                  <input type="color" value={activeSection.textColor} onChange={(event) => updateSection(activeSection.id, { textColor: event.target.value })} />
                </label>
              </div>
              <button className="btn btn-danger section-remove" type="button" onClick={() => removeSection(activeSection.id)}>Remove section</button>
            </section>
          )}

          <section className="editor-block brand-properties">
            <div className="eyebrow">Brand settings</div>
            <label className="editor-field">
              Brand name
              <input maxLength={60} value={config.brandName} onChange={(event) => updateBrandField("brandName", event.target.value)} />
            </label>
            <label className="editor-field">
              Main headline
              <input maxLength={120} value={config.headline} onChange={(event) => updateBrandField("headline", event.target.value)} />
            </label>
            <label className="editor-field">
              Main description
              <textarea rows={3} maxLength={500} value={config.description} onChange={(event) => updateBrandField("description", event.target.value)} />
            </label>
            <label className="editor-field">
              Primary brand colour
              <input type="color" value={config.primaryColor} onChange={(event) => updateBrandColor(event.target.value)} />
            </label>
            <label className="editor-field">
              Saved Deriv symbol
              <select value={config.selectedDerivSymbol} onChange={(event) => {
                setConfig((current) => ({ ...current, selectedDerivSymbol: event.target.value as WebsiteConfig["selectedDerivSymbol"] }));
                setDirty(true);
              }}>
                <option value="R_25">Volatility 25 Index (R_25)</option>
                <option value="R_50">Volatility 50 Index (R_50)</option>
                <option value="R_100">Volatility 100 Index (R_100)</option>
              </select>
            </label>
          </section>
        </aside>

        <section className="editor-canvas-panel" aria-label="Website preview">
          <div className="editor-canvas-toolbar">
            <div><span className="eyebrow">Live preview</span><strong>{config.brandName}</strong></div>
            <div className="preview-toolbar-controls">
              <div className="preview-device-switch" role="group" aria-label="Preview width">
                <button type="button" className={preview === "desktop" ? "selected" : ""} onClick={() => setPreview("desktop")} aria-pressed={preview === "desktop"}>Desktop</button>
                <button type="button" className={preview === "tablet" ? "selected" : ""} onClick={() => setPreview("tablet")} aria-pressed={preview === "tablet"}>Tablet</button>
                <button type="button" className={preview === "mobile" ? "selected" : ""} onClick={() => setPreview("mobile")} aria-pressed={preview === "mobile"}>Mobile</button>
              </div>
              <form action={saveWebsiteConfig}>
                <input type="hidden" name="projectId" value={projectId} />
                <input type="hidden" name="websiteConfig" value={JSON.stringify(config)} />
                <SaveButton />
              </form>
            </div>
          </div>
          {saved && <p className="editor-feedback success" role="status">Website changes saved.</p>}
          {dirty && <p className="editor-unsaved" role="status">You have unsaved changes.</p>}
          {error && <p className="editor-feedback error" role="alert">
            {error === "validation" ? "Some settings are invalid. Review links, colours, and field lengths before saving." : error === "load" ? "Saved settings could not be loaded. Your preview uses safe defaults." : error === "save" ? "We could not save your website. Please try again." : "This project is unavailable or you do not have permission to edit it."}
          </p>}
          <div className={`editor-preview-stage ${preview}`}>
            <WebsitePreview config={config} />
          </div>
          <p className="editor-preview-note">Preview only. This independent website is not affiliated with Deriv. Check all claims and links before publishing.</p>
        </section>
      </div>
    </main>
  );
}
