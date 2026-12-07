export default function Home() {
  return (
    <main className="shell">
      <nav className="nav">
        <a className="brand" href="#"><span className="brand-mark"><span>R</span></span><span className="brand-text">RAX <span style={{color:"#839cff"}}>DERIV</span> BUILDER</span></a>
        <div className="nav-links"><a href="#features">Features</a><a href="#templates">Templates</a><a href="#pricing">Pricing</a></div>
        <div className="nav-actions"><a className="btn btn-ghost" href="/login">Sign in</a><a className="btn btn-primary" href="/login">Start building</a></div>
      </nav>
      <section className="hero">
        <div className="eyebrow"><span>●</span> The professional trading site builder</div>
        <h1>Build trading brands.<br/><span className="gradient-text">Publish in minutes.</span></h1>
        <p className="hero-copy">Create polished Deriv-related websites with a visual editor, professional templates, secure publishing and independent workspaces.</p>
        <div className="hero-actions"><a className="btn btn-primary" href="/dashboard">Build your website →</a><a className="btn btn-ghost" href="#templates">Explore templates</a></div>
        <div className="trust-row"><span>✓ No code required</span><span>✓ Responsive by default</span><span>✓ Independent workspaces</span></div>
        <div className="preview-wrap">
          <div className="browser">
            <div className="browser-bar"><span className="dot"/><span className="dot"/><span className="dot"/><div className="browser-url">rax.trade/dashboard</div></div>
            <div className="builder-preview">
              <aside className="toolrail"><div className="tool active">▦ &nbsp;Sections</div><div className="tool">Aa &nbsp;Typography</div><div className="tool">◉ &nbsp;Colours</div><div className="tool">⌁ &nbsp;Components</div></aside>
              <div className="canvas"><div className="mini-site"><div className="mini-nav"><strong>AXIS<span style={{color:"#718cff"}}>.TRADE</span></strong><div className="mini-pill"/></div><div className="mini-chart"><div className="chart-head"><div><div style={{fontSize:10,color:"#8d96a8"}}>Portfolio value</div><div className="chart-value">$84,240</div></div><span className="gain">↗ 12.8%</span></div><div className="chart-bars">{[45,58,38,72,64,82,58,88,70,92,78,100].map((h,i)=><div className="bar" key={i} style={{height:`${h}%`}}/> )}</div></div></div></div>
              <aside className="properties"><div style={{fontSize:11,color:"#7f899d",marginBottom:12}}>PROPERTIES</div><div className="prop"/><div className="prop"/><div className="prop"/><div className="prop"/></aside>
            </div>
          </div>
        </div>
      </section>
      <section className="section" id="features"><div className="section-head"><div><div className="eyebrow">Everything you need</div><h2>One platform. Complete control.</h2></div></div><div className="features">
        <article className="feature"><div className="feature-icon">⌁</div><h3>Visual website builder</h3><p>Edit sections, branding and layouts in real time with persistent project configurations.</p></article>
        <article className="feature"><div className="feature-icon">◫</div><h3>Professional templates</h3><p>Launch from polished trading, fintech and forex designs built for desktop and mobile.</p></article>
        <article className="feature"><div className="feature-icon">⇄</div><h3>Secure publishing</h3><p>Manage subdomains, custom domains and deployment status through one controlled workspace.</p></article>
      </div></section>
      <section className="section" id="templates"><div className="section-head"><div><div className="eyebrow">Template library</div><h2>Start with a proven look.</h2></div></div><div className="features">
        <article className="feature"><div className="feature-icon">TP</div><h3>Trading Pro</h3><p>Data-forward trading brand with responsive sections and conversion-focused calls to action.</p></article>
        <article className="feature"><div className="feature-icon">FB</div><h3>Fintech Blue</h3><p>A crisp blue fintech identity for services, markets and account onboarding.</p></article>
        <article className="feature"><div className="feature-icon">MD</div><h3>Minimal Dark</h3><p>A restrained dark interface for premium strategy and advisory brands.</p></article>
      </div></section>
      <section className="section" id="pricing"><div className="section-head"><div><div className="eyebrow">Simple plans</div><h2>Scale when you are ready.</h2></div></div><div className="plans">
        <article className="plan"><h3>Free</h3><div className="price">$0</div><ul><li>1 website</li><li>Builder subdomain</li><li>Basic editing</li></ul><a className="btn btn-ghost" href="/login" style={{width:"100%"}}>Get started</a></article>
        <article className="plan featured"><h3>Pro</h3><div className="price">$29</div><ul><li>5 websites</li><li>All standard templates</li><li>Custom domains</li></ul><a className="btn btn-primary" href="/login" style={{width:"100%"}}>Choose Pro</a></article>
        <article className="plan"><h3>Business</h3><div className="price">$79</div><ul><li>20 websites</li><li>Premium templates</li><li>Priority support</li></ul><a className="btn btn-ghost" href="/login" style={{width:"100%"}}>Choose Business</a></article>
      </div></section>
      <footer className="footer"><div className="footer-inner"><div className="brand"><span className="brand-mark"><span>R</span></span><span>RAX DERIV BUILDER</span></div><span>Independent website builder — not affiliated with Deriv.</span></div></footer>
    </main>
  );
}
