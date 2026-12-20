import {
  safeWebsiteHref,
  safeWebsiteImageUrl,
  type WebsiteConfig,
  type WebsiteSection,
} from "@/lib/website-config";

function SectionLink({ label, href, primaryColor }: { label: string; href: string; primaryColor: string }) {
  const safeHref = safeWebsiteHref(href);
  if (!label || !safeHref) return null;
  const external = safeHref.startsWith("https://");
  return (
    <a
      className="preview-link"
      href={safeHref}
      style={{ "--preview-primary": primaryColor } as React.CSSProperties}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {label}
    </a>
  );
}

function SectionImage({ imageUrl, heading }: { imageUrl: string; heading: string }) {
  const safeImage = safeWebsiteImageUrl(imageUrl);
  if (!safeImage) return null;
  return (
    <div
      className="preview-section-image"
      role="img"
      aria-label={heading || "Section image"}
      style={{ backgroundImage: `linear-gradient(180deg,rgba(8,12,22,.05),rgba(8,12,22,.35)),url("${safeImage}")` }}
    />
  );
}

function itemHref(item: string) {
  const label = item.split("|", 1)[0].trim();
  return `#${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

function WebsiteSectionView({
  section,
  config,
}: {
  section: WebsiteSection;
  config: WebsiteConfig;
}) {
  if (!section.visible) return null;
  const content = section.body && <p className="preview-section-body">{section.body}</p>;
  const image = <SectionImage imageUrl={section.imageUrl} heading={section.heading} />;
  const action = (
    <SectionLink label={section.buttonLabel} href={section.buttonHref} primaryColor={config.primaryColor} />
  );
  const items = section.items;

  return (
    <section
      id={section.id}
      className={`preview-section preview-${section.type}`}
      style={{
        backgroundColor: section.backgroundColor,
        color: section.textColor,
        textAlign: section.alignment,
      }}
      data-spacing={section.spacing}
    >
      {section.type === "header" ? (
        <div className="preview-header-content">
          <a className="preview-brand" href="#top">{section.heading || config.brandName}</a>
          <nav aria-label="Website navigation">
            {items.map((item) => <a href={itemHref(item)} key={item}>{item.split("|", 1)[0]}</a>)}
          </nav>
          {action}
        </div>
      ) : section.type === "market-symbols" ? (
        <>
          <h2>{section.heading}</h2>
          {content}
          <div className="preview-symbol-grid">
            {items.map((item) => <span className="preview-symbol" key={item}>{item}</span>)}
          </div>
          {image}
        </>
      ) : section.type === "features" ? (
        <>
          <h2>{section.heading}</h2>
          {content}
          <div className="preview-feature-grid">
            {items.map((item) => <article key={item}><span aria-hidden="true">✦</span><h3>{item}</h3><p>{section.body}</p></article>)}
          </div>
          {image}
        </>
      ) : section.type === "faq" ? (
        <>
          <h2>{section.heading}</h2>
          {content}
          <div className="preview-faq-list">
            {items.map((item) => {
              const [question, answer] = item.split("|", 2);
              return <details key={item}><summary>{question || item}</summary><p>{answer || section.body}</p></details>;
            })}
          </div>
        </>
      ) : section.type === "contact" ? (
        <>
          <h2>{section.heading}</h2>
          {content}
          {items.map((item) => <p key={item}>{item}</p>)}
          {action}
          {image}
        </>
      ) : section.type === "footer" ? (
        <div className="preview-footer-content">
          <div><strong>{section.heading || config.brandName}</strong>{content}</div>
          <nav aria-label="Footer navigation">
            {items.map((item) => <a href={itemHref(item)} key={item}>{item.split("|", 1)[0]}</a>)}
          </nav>
        </div>
      ) : (
        <>
          {section.type === "about" && image}
          <div className="preview-section-copy">
            {section.type === "hero" && <span className="preview-kicker">Independent market information</span>}
            <h2>{section.heading}</h2>
            {content}
            {action}
          </div>
          {section.type !== "about" && image}
          {section.type === "market-information" && (
            <p className="preview-disclaimer">Public information only. Not financial advice or a recommendation to trade. This independent website is not affiliated with Deriv.</p>
          )}
        </>
      )}
    </section>
  );
}

export default function WebsitePreview({ config }: { config: WebsiteConfig }) {
  return (
    <div className={`website-preview-canvas template-${config.templateId}`} id="top">
      {config.sections.map((section) => (
        <WebsiteSectionView key={section.id} section={section} config={config} />
      ))}
    </div>
  );
}
