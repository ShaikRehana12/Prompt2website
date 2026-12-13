
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <main class="home-page">

      <!-- Navigation -->
    
      
      <!-- Hero -->
      <section class="hero-section">
        <div class="hero-content">

          <div class="announcement">
            <span class="announcement-dot"></span>
            AI-powered full-stack development
            <span class="announcement-arrow">↗</span>
          </div>

          <h1>
            Turn your ideas into
            <span class="gradient-text">web applications.</span>
          </h1>

          <p class="hero-description">
            Describe your idea, choose your preferred technology stack,
            and let Prompt2Website transform your requirements into a
            structured full-stack project blueprint.
          </p>

          <div class="hero-actions">
            <a routerLink="/dashboard" class="primary-button">
              Generate Your Project <span>→</span>
            </a>

            <a href="#workflow" class="secondary-button">
              Explore how it works
            </a>
          </div>

          <div class="hero-trust">
            <div class="trust-avatars">
              <span>AI</span>
              <span>JS</span>
              <span>J</span>
            </div>
            <p>From idea to architecture, all in one place.</p>
          </div>
        </div>

        <!-- Project Preview -->
        <div class="hero-preview">
          <div class="preview-glow"></div>

          <div class="editor-window">
            <div class="editor-header">
              <div class="window-dots">
                <span></span><span></span><span></span>
              </div>
              <div class="editor-title">prompt2website / project-preview</div>
              <span class="preview-status">● Generated preview</span>
            </div>

            <div class="editor-body">
              <div class="editor-sidebar">
                <div class="sidebar-label">PROJECT</div>
                <div class="sidebar-item active">▣ Overview</div>
                <div class="sidebar-item">▤ Architecture</div>
                <div class="sidebar-item">⌘ Technologies</div>
                <div class="sidebar-item">▧ File Structure</div>
                <div class="sidebar-item">◈ API Design</div>
              </div>

              <div class="editor-content">
                <div class="project-heading">
                  <div>
                    <span class="project-tag">GENERATED PROJECT</span>
                    <h3>Task Management App</h3>
                    <p>Your application blueprint is ready.</p>
                  </div>
                  <span class="success-icon">✓</span>
                </div>

                <div class="stack-preview">
                  <div class="stack-card">
                    <span class="stack-icon angular">A</span>
                    <div>
                      <small>FRONTEND</small>
                      <strong>Angular</strong>
                    </div>
                  </div>

                  <div class="stack-card">
                    <span class="stack-icon spring">S</span>
                    <div>
                      <small>BACKEND</small>
                      <strong>Spring Boot</strong>
                    </div>
                  </div>

                  <div class="stack-card">
                    <span class="stack-icon database">D</span>
                    <div>
                      <small>DATABASE</small>
                      <strong>MySQL</strong>
                    </div>
                  </div>
                </div>

                <div class="code-preview">
                  <div class="code-header">
                    <span>project-structure</span>
                    <span>⌘</span>
                  </div>
                  <div class="code-lines">
                    <p><span class="code-purple">src/</span></p>
                    <p class="indent">├── <span class="code-blue">frontend/</span></p>
                    <p class="indent2">├── components/</p>
                    <p class="indent2">└── services/</p>
                    <p class="indent">├── <span class="code-green">backend/</span></p>
                    <p class="indent2">├── controller/</p>
                    <p class="indent2">├── service/</p>
                    <p class="indent2">└── repository/</p>
                    <p class="indent">└── <span class="code-yellow">database/</span></p>
                  </div>
                </div>

                <div class="generation-footer">
                  <span><span class="live-dot"></span> Blueprint generated</span>
                  <span>Ready to explore ↗</span>
                </div>
              </div>
            </div>
          </div>

          <div class="floating-card floating-top">
            <span class="floating-icon">✦</span>
            <div>
              <strong>AI Architecture</strong>
              <small>Structured project plan</small>
            </div>
          </div>

          <div class="floating-card floating-bottom">
            <span class="floating-check">✓</span>
            <div>
              <strong>Project blueprint</strong>
              <small>Successfully prepared</small>
            </div>
          </div>
        </div>
      </section>

      <!-- Technology strip -->
      <section class="technology-strip" id="technologies">
        <p>BUILD WITH YOUR PREFERRED TECHNOLOGY STACK</p>
        <div class="technology-list">
          <span><b class="tech-angular">A</b> Angular</span>
          <span><b class="tech-react">R</b> React</span>
          <span><b class="tech-vue">V</b> Vue</span>
          <span><b class="tech-java">J</b> Spring Boot</span>
          <span><b class="tech-node">N</b> Node.js</span>
          <span><b class="tech-db">D</b> MySQL</span>
        </div>
      </section>

      <!-- Features -->
      <section class="features-section" id="features">
        <div class="section-heading">
          <span class="section-eyebrow">WHY PROMPT2WEBSITE</span>
          <h2>Everything you need to start<br />
            <span class="gradient-text">building smarter.</span>
          </h2>
          <p>
            Move from an initial idea to a clear development blueprint
            without starting from a blank page.
          </p>
        </div>

        <div class="features-grid">
          <article class="feature-card">
            <div class="feature-icon purple">✦</div>
            <h3>AI-powered generation</h3>
            <p>
              Describe your application requirements in natural language
              and turn them into a structured project plan.
            </p>
            <span class="feature-link">Explore generation <b>↗</b></span>
          </article>

          <article class="feature-card">
            <div class="feature-icon blue">⌘</div>
            <h3>Flexible tech stacks</h3>
            <p>
              Select your preferred frontend, backend, and database
              technologies to shape your application.
            </p>
            <span class="feature-link">Choose your stack <b>↗</b></span>
          </article>

          <article class="feature-card">
            <div class="feature-icon green">▤</div>
            <h3>Project architecture</h3>
            <p>
              Explore organized project structures, application layers,
              and the relationships between components.
            </p>
            <span class="feature-link">View architecture <b>↗</b></span>
          </article>

          <article class="feature-card">
            <div class="feature-icon orange">⌨</div>
            <h3>Code blueprint</h3>
            <p>
              Get a structured starting point with relevant files,
              folders, and development guidance.
            </p>
            <span class="feature-link">Explore blueprint <b>↗</b></span>
          </article>

          <article class="feature-card">
            <div class="feature-icon pink">◷</div>
            <h3>Project history</h3>
            <p>
              Keep track of your generated project blueprints and
              revisit your previous ideas.
            </p>
            <span class="feature-link">Manage projects <b>↗</b></span>
          </article>

          <article class="feature-card">
            <div class="feature-icon cyan">◈</div>
            <h3>Developer-friendly workflow</h3>
            <p>
              Review your requirements and technology selections
              before preparing your project blueprint.
            </p>
            <span class="feature-link">Start building <b>↗</b></span>
          </article>
        </div>
      </section>

      <!-- Workflow -->
      <section class="workflow-section" id="workflow">
        <div class="workflow-intro">
          <span class="section-eyebrow">SIMPLE WORKFLOW</span>
          <h2>From prompt to<br />
            <span class="gradient-text">project blueprint.</span>
          </h2>
          <p>
            A straightforward workflow that helps you organize your
            application idea before development begins.
          </p>
          <a routerLink="/dashboard" class="primary-button">
            Start your project <span>→</span>
          </a>
        </div>

        <div class="workflow-steps">
          <article class="workflow-step">
            <div class="step-number">01</div>
            <div class="step-content">
              <span class="step-icon">✎</span>
              <h3>Describe your idea</h3>
              <p>
                Explain what you want to build, its purpose,
                and the features your application needs.
              </p>
            </div>
          </article>

          <article class="workflow-step">
            <div class="step-number">02</div>
            <div class="step-content">
              <span class="step-icon">⌘</span>
              <h3>Select your technologies</h3>
              <p>
                Choose the frontend, backend, and database
                that best fit your project.
              </p>
            </div>
          </article>

          <article class="workflow-step">
            <div class="step-number">03</div>
            <div class="step-content">
              <span class="step-icon">✦</span>
              <h3>Generate your blueprint</h3>
              <p>
                Review your project architecture and
                organized development structure.
              </p>
            </div>
          </article>
        </div>
      </section>

      <!-- CTA -->
      <section class="cta-section">
        <div class="cta-glow"></div>
        <div class="cta-content">
          <span class="section-eyebrow">YOUR NEXT PROJECT STARTS HERE</span>
          <h2>Have an idea?<br />
            <span class="gradient-text">Let's build its blueprint.</span>
          </h2>
          <p>
            Turn your requirements into a structured project plan
            with Prompt2Website.
          </p>
          <a routerLink="/dashboard" class="primary-button cta-button">
            Create Your Project <span>→</span>
          </a>
        </div>
      </section>

      <!-- Footer -->
      
      <!-- Floating Assistant -->
      <button
        class="assistant-button"
        type="button"
        (click)="toggleAssistant()"
        aria-label="Open project assistant">
        <span *ngIf="!assistantOpen">✦</span>
        <span *ngIf="assistantOpen">×</span>
      </button>

      <div class="assistant-panel" *ngIf="assistantOpen">
        <div class="assistant-header">
          <div class="assistant-avatar">✦</div>
          <div>
            <strong>Project Assistant</strong>
            <small><span class="live-dot"></span> Ready to help</small>
          </div>
          <button type="button" (click)="toggleAssistant()">×</button>
        </div>

        <div class="assistant-body">
          <div class="assistant-message">
            Hi! 👋 Welcome to Prompt2Website.
            <br /><br />
            I can help you get started with your next application idea.
            Describe your project and let's create a blueprint!
          </div>

          <p class="assistant-hint">
            Ready to create your first project?
          </p>

          <a routerLink="/dashboard" class="assistant-start"
             (click)="toggleAssistant()">
            Start generating <span>→</span>
          </a>
        </div>
      </div>

    </main>
  `,
  styles: [`
    :host {
      display: block;
      font-family: Inter, "Segoe UI", Arial, sans-serif;
      color: #edf2ff;
    }

    * {
      box-sizing: border-box;
    }

 .home-page {
  min-height: 100vh;
  overflow: hidden;

  background: var(--page);
  color: var(--text);

  transition: background .25s ease, color .25s ease;
}
    a {
      color: inherit;
      text-decoration: none;
    }

    button {
      font: inherit;
    }

    /* Navigation */

    .navbar {
      height: 76px;
      padding: 0 7%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,.07);
      background: rgba(8,13,27,.94);
      position: relative;
      z-index: 5;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 19px;
      font-weight: 750;
      letter-spacing: -.6px;
    }

    .brand-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      background: linear-gradient(135deg,#6d63ff,#348bff);
      color: white;
      font-size: 20px;
      font-weight: 800;
      box-shadow: 0 4px 20px rgba(91,103,255,.3);
    }

    .brand-highlight {
      color: #8a91ff;
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: 34px;
    }

    .nav-links a,
    .login-link {
      font-size: 13px;
      color: #9ba9c3;
      transition: color .2s;
    }

    .nav-links a:hover,
    .login-link:hover {
      color: #fff;
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 25px;
    }

    .nav-cta {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 18px;
      border-radius: 8px;
      background: #655cf6;
      color: #fff;
      font-size: 13px;
      font-weight: 650;
      transition: .2s;
    }

    .nav-cta:hover,
    .primary-button:hover {
      background: #7971ff;
      transform: translateY(-2px);
    }

    /* Hero */

    .hero-section {
      min-height: 650px;
      padding: 95px 7% 105px;
      display: grid;
      grid-template-columns: 1fr 1.05fr;
      align-items: center;
      gap: 55px;
      position: relative;
      background:
        radial-gradient(ellipse at 80% 40%,rgba(72,67,205,.17),transparent 42%),
        radial-gradient(ellipse at 5% 10%,rgba(31,109,204,.12),transparent 35%);
    }

    .hero-content {
      max-width: 590px;
      position: relative;
      z-index: 1;
    }

    .announcement {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 8px 13px;
      margin-bottom: 28px;
      border: 1px solid rgba(130,123,255,.25);
      border-radius: 30px;
      background: rgba(103,91,255,.09);
      color: #b8b6ff;
      font-size: 11px;
      font-weight: 650;
      letter-spacing: .3px;
    }

    .announcement-dot,
    .live-dot {
      width: 7px;
      height: 7px;
      display: inline-block;
      border-radius: 50%;
      background: #54dbad;
      box-shadow: 0 0 10px rgba(84,219,173,.5);
    }

    .announcement-arrow {
      margin-left: 5px;
    }

    h1 {
      margin: 0;
      max-width: 600px;
      font-size: clamp(42px,5.1vw,68px);
      line-height: 1.09;
      font-weight: 800;
      letter-spacing: -3px;
    }

    .gradient-text {
      background: linear-gradient(100deg,#8b81ff 5%,#59b8ff 55%,#70e1d0 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }

    .hero-description {
      max-width: 510px;
      margin: 25px 0 30px;
      color: #9ba9c3;
      font-size: 15px;
      line-height: 1.9;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
    }

    .primary-button {
      min-height: 48px;
      padding: 0 21px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
      background: #655cf6;
      color: white;
      font-size: 13px;
      font-weight: 700;
      transition: .2s;
      box-shadow: 0 8px 28px rgba(101,92,246,.2);
    }

    .secondary-button {
      min-height: 48px;
      padding: 0 18px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid rgba(255,255,255,.13);
      border-radius: 8px;
      color: #c4cde0;
      font-size: 13px;
      transition: .2s;
    }

    .secondary-button:hover {
      border-color: #827bff;
      background: rgba(255,255,255,.04);
    }

    .hero-trust {
      display: flex;
      align-items: center;
      gap: 13px;
      margin-top: 40px;
    }

    .trust-avatars {
      display: flex;
      padding-left: 4px;
    }

    .trust-avatars span {
      width: 29px;
      height: 29px;
      margin-left: -4px;
      border: 2px solid #10182c;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: #292b57;
      color: #d9d6ff;
      font-size: 9px;
      font-weight: 800;
    }

    .trust-avatars span:nth-child(2) {
      background: #174d68;
    }

    .trust-avatars span:nth-child(3) {
      background: #385a44;
    }

    .hero-trust p {
      margin: 0;
      color: #8796b0;
      font-size: 11px;
    }

    /* Preview */

    .hero-preview {
      min-width: 0;
      position: relative;
      padding: 15px;
    }

    .preview-glow {
      position: absolute;
      inset: 12%;
      background: #6158ed;
      filter: blur(100px);
      opacity: .19;
    }

    .editor-window {
      position: relative;
      z-index: 1;
      overflow: hidden;
      border: 1px solid rgba(151,164,211,.22);
      border-radius: 15px;
      background: #10182b;
      box-shadow: 0 30px 90px rgba(0,0,0,.42);
      transform: perspective(1200px) rotateY(-3deg);
    }

    .editor-header {
      height: 48px;
      padding: 0 15px;
      display: flex;
      align-items: center;
      gap: 14px;
      background: #151f35;
      border-bottom: 1px solid rgba(255,255,255,.07);
    }

    .window-dots {
      display: flex;
      gap: 5px;
    }

    .window-dots span {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #f16b79;
    }

    .window-dots span:nth-child(2) {
      background: #e9bc61;
    }

    .window-dots span:nth-child(3) {
      background: #58c99b;
    }

    .editor-title {
      flex: 1;
      color: #8998b3;
      font-size: 10px;
    }

    .preview-status {
      color: #70ddb0;
      font-size: 9px;
    }

    .editor-body {
      display: grid;
      grid-template-columns: 125px 1fr;
      min-height: 365px;
    }

    .editor-sidebar {
      padding: 20px 10px;
      border-right: 1px solid rgba(255,255,255,.07);
      background: #0d1527;
    }

    .sidebar-label {
      padding: 0 8px 14px;
      color: #667591;
      font-size: 8px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    .sidebar-item {
      padding: 10px 8px;
      margin-bottom: 5px;
      border-radius: 5px;
      color: #8190aa;
      font-size: 9px;
    }

    .sidebar-item.active {
      background: rgba(111,100,255,.17);
      color: #b7b0ff;
    }

    .editor-content {
      min-width: 0;
      padding: 22px 19px 15px;
    }

    .project-heading {
      display: flex;
      justify-content: space-between;
      gap: 10px;
    }

    .project-tag {
      color: #9189ff;
      font-size: 8px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    .project-heading h3 {
      margin: 8px 0 5px;
      font-size: 18px;
      letter-spacing: -.5px;
    }

    .project-heading p {
      margin: 0;
      color: #8593ad;
      font-size: 10px;
    }

    .success-icon {
      width: 25px;
      height: 25px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: rgba(72,213,156,.15);
      color: #63dbad;
      font-size: 13px;
    }

    .stack-preview {
      display: grid;
      grid-template-columns: repeat(3,minmax(0,1fr));
      gap: 8px;
      margin: 22px 0;
    }

    .stack-card {
      min-width: 0;
      padding: 11px 8px;
      display: flex;
      align-items: center;
      gap: 7px;
      border: 1px solid rgba(255,255,255,.08);
      border-radius: 7px;
      background: #151f35;
    }

    .stack-icon {
      width: 25px;
      height: 25px;
      flex-shrink: 0;
      display: grid;
      place-items: center;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 800;
    }

    .angular {
      color: #ff8585;
      background: rgba(244,67,54,.15);
    }

    .spring {
      color: #7bdba7;
      background: rgba(69,190,117,.15);
    }

    .database {
      color: #70baff;
      background: rgba(64,145,255,.15);
    }

    .stack-card small,
    .stack-card strong {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .stack-card small {
      margin-bottom: 4px;
      color: #7888a5;
      font-size: 7px;
    }

    .stack-card strong {
      color: #dce5f7;
      font-size: 9px;
    }

    .code-preview {
      overflow: hidden;
      border: 1px solid rgba(255,255,255,.08);
      border-radius: 7px;
      background: #0b1324;
    }

    .code-header {
      padding: 9px 12px;
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,.07);
      color: #8999b5;
      font-size: 9px;
    }

    .code-lines {
      padding: 11px 13px;
      font-family: Consolas, monospace;
      font-size: 9px;
      line-height: 1.65;
    }

    .code-lines p {
      margin: 0;
      color: #9aa9c5;
    }

    .indent {
      padding-left: 13px;
    }

    .indent2 {
      padding-left: 27px;
    }

    .code-purple { color: #b9a0ff; }
    .code-blue { color: #6cbcff; }
    .code-green { color: #74d9ad; }
    .code-yellow { color: #f2ca7a; }

    .generation-footer {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin-top: 14px;
      color: #70dcb0;
      font-size: 9px;
    }

    .generation-footer span:last-child {
      color: #9c9aff;
    }

    .floating-card {
      position: absolute;
      z-index: 2;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 15px;
      border: 1px solid rgba(160,170,215,.2);
      border-radius: 10px;
      background: rgba(23,32,55,.96);
      box-shadow: 0 15px 35px rgba(0,0,0,.3);
    }

    .floating-top {
      top: -10px;
      right: -12px;
    }

    .floating-bottom {
      bottom: -17px;
      left: -18px;
    }

    .floating-icon,
    .floating-check {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      display: grid;
      place-items: center;
      background: rgba(116,105,255,.17);
      color: #a99fff;
    }

    .floating-check {
      background: rgba(72,213,156,.15);
      color: #70dcb0;
    }

    .floating-card strong,
    .floating-card small {
      display: block;
    }

    .floating-card strong {
      color: #e4eaff;
      font-size: 10px;
    }

    .floating-card small {
      margin-top: 4px;
      color: #8c9bb5;
      font-size: 8px;
    }

    /* Technology strip */

    .technology-strip {
      padding: 32px 7% 38px;
      border-top: 1px solid rgba(255,255,255,.06);
      border-bottom: 1px solid rgba(255,255,255,.06);
      background: #0b1222;
      text-align: center;
    }

    .technology-strip > p {
      margin: 0 0 25px;
      color: #7585a2;
      font-size: 9px;
      font-weight: 750;
      letter-spacing: 1.6px;
    }

    .technology-list {
      display: flex;
      justify-content: center;
      align-items: center;
      flex-wrap: wrap;
      gap: 34px;
    }

    .technology-list span {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #aebbd1;
      font-size: 13px;
      font-weight: 650;
    }

    .technology-list b {
      width: 23px;
      height: 23px;
      display: grid;
      place-items: center;
      border-radius: 6px;
      font-size: 11px;
    }

    .tech-angular { color: #ff818c; background: rgba(244,67,54,.15); }
    .tech-react { color: #65d5f8; background: rgba(40,180,220,.14); }
    .tech-vue { color: #75dfa5; background: rgba(60,190,120,.14); }
    .tech-java { color: #f3bd79; background: rgba(220,145,70,.14); }
    .tech-node { color: #8edb8b; background: rgba(80,180,80,.14); }
    .tech-db { color: #8bbaff; background: rgba(80,130,240,.14); }

    /* Features */

    .features-section {
      padding: 110px 7%;
      background: #080d1b;
    }

    .section-heading {
      max-width: 650px;
      margin: 0 auto 55px;
      text-align: center;
    }

    .section-eyebrow {
      color: #938bff;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.8px;
    }

    .section-heading h2,
    .workflow-intro h2,
    .cta-content h2 {
      margin: 16px 0;
      font-size: clamp(32px,4vw,46px);
      line-height: 1.18;
      letter-spacing: -1.8px;
    }

    .section-heading > p,
    .workflow-intro > p,
    .cta-content > p {
      color: #95a4be;
      font-size: 14px;
      line-height: 1.8;
    }

    .features-grid {
      display: grid;
      grid-template-columns: repeat(3,minmax(0,1fr));
      gap: 17px;
    }

    .feature-card {
      min-height: 225px;
      padding: 25px;
      border: 1px solid rgba(255,255,255,.08);
      border-radius: 12px;
      background: linear-gradient(145deg,#111b30,#0d1526);
      transition: transform .25s,border-color .25s;
    }

    .feature-card:hover {
      transform: translateY(-5px);
      border-color: rgba(133,124,255,.45);
    }

    .feature-icon {
      width: 42px;
      height: 42px;
      display: grid;
      place-items: center;
      margin-bottom: 22px;
      border-radius: 10px;
      font-size: 19px;
    }

    .purple { color: #b7a7ff; background: rgba(132,106,255,.15); }
    .blue { color: #83baff; background: rgba(69,137,255,.15); }
    .green { color: #7ce0b2; background: rgba(62,196,136,.15); }
    .orange { color: #ffbd85; background: rgba(245,151,77,.15); }
    .pink { color: #f6a2ce; background: rgba(229,104,174,.15); }
    .cyan { color: #7ad9e9; background: rgba(61,188,213,.15); }

    .feature-card h3 {
      margin: 0 0 10px;
      font-size: 16px;
    }

    .feature-card p {
      min-height: 65px;
      margin: 0;
      color: #92a0b9;
      font-size: 12px;
      line-height: 1.8;
    }

    .feature-link {
      display: inline-flex;
      gap: 10px;
      margin-top: 17px;
      color: #a8a2ff;
      font-size: 10px;
      font-weight: 700;
    }

    /* Workflow */

    .workflow-section {
      padding: 100px 9%;
      display: grid;
      grid-template-columns: .85fr 1.15fr;
      gap: 80px;
      align-items: center;
      background: #0c1426;
      border-top: 1px solid rgba(255,255,255,.06);
      border-bottom: 1px solid rgba(255,255,255,.06);
    }

    .workflow-intro h2 {
      margin-top: 18px;
    }

    .workflow-intro > p {
      max-width: 390px;
      margin-bottom: 28px;
    }

    .workflow-steps {
      display: grid;
      gap: 14px;
    }

    .workflow-step {
      display: flex;
      gap: 20px;
      padding: 22px;
      border: 1px solid rgba(255,255,255,.07);
      border-radius: 10px;
      background: #111c30;
      transition: border-color .2s;
    }

    .workflow-step:hover {
      border-color: rgba(137,126,255,.45);
    }

    .step-number {
      padding-top: 4px;
      color: #7e77f8;
      font-family: Consolas, monospace;
      font-size: 14px;
      font-weight: 800;
    }

    .step-content {
      flex: 1;
    }

    .step-icon {
      color: #a7a1ff;
      font-size: 17px;
    }

    .step-content h3 {
      margin: 9px 0 6px;
      font-size: 15px;
    }

    .step-content p {
      margin: 0;
      color: #91a0b8;
      font-size: 12px;
      line-height: 1.8;
    }

    /* CTA */

    .cta-section {
      padding: 100px 7%;
      text-align: center;
      position: relative;
      overflow: hidden;
      background:
        radial-gradient(ellipse at 50% 110%,rgba(98,83,255,.24),transparent 60%),
        #080d1b;
    }

    .cta-content {
      position: relative;
      z-index: 1;
    }

    .cta-content h2 {
      font-size: clamp(35px,4.6vw,52px);
    }

    .cta-content > p {
      max-width: 500px;
      margin: 0 auto 27px;
    }

    .cta-button {
      margin: 0 auto;
    }

    /* Footer */

    .footer {
      min-height: 90px;
      padding: 22px 7%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      border-top: 1px solid rgba(255,255,255,.07);
      background: #0b1222;
    }

    .footer .brand {
      font-size: 15px;
    }

    .footer .brand-icon {
      width: 29px;
      height: 29px;
      font-size: 16px;
    }

    .footer p,
    .copyright {
      color: #7f8da7;
      font-size: 10px;
    }

    /* Assistant */

    .assistant-button {
      width: 54px;
      height: 54px;
      position: fixed;
      z-index: 20;
      right: 26px;
      bottom: 25px;
      border: 0;
      border-radius: 50%;
      background: linear-gradient(135deg,#7569ff,#438eff);
      color: white;
      font-size: 25px;
      cursor: pointer;
      box-shadow: 0 7px 30px rgba(93,102,255,.42);
      transition: transform .2s;
    }

    .assistant-button:hover {
      transform: scale(1.08);
    }

    .assistant-panel {
      width: 320px;
      position: fixed;
      z-index: 19;
      right: 26px;
      bottom: 92px;
      overflow: hidden;
      border: 1px solid rgba(145,151,222,.25);
      border-radius: 13px;
      background: #111b30;
      box-shadow: 0 20px 60px rgba(0,0,0,.45);
    }

    .assistant-header {
      padding: 16px;
      display: flex;
      align-items: center;
      gap: 11px;
      border-bottom: 1px solid rgba(255,255,255,.08);
      background: #17233c;
    }

    .assistant-avatar {
      width: 34px;
      height: 34px;
      display: grid;
      place-items: center;
      border-radius: 10px;
      background: #665df6;
      color: white;
    }

    .assistant-header strong,
    .assistant-header small {
      display: block;
    }

    .assistant-header strong {
      font-size: 12px;
    }

    .assistant-header small {
      margin-top: 5px;
      color: #85d9b5;
      font-size: 9px;
    }

    .assistant-header > button {
      margin-left: auto;
      border: 0;
      background: transparent;
      color: #aab7ce;
      font-size: 20px;
      cursor: pointer;
    }

    .assistant-body {
      padding: 17px;
    }

    .assistant-message {
      padding: 13px;
      border: 1px solid rgba(255,255,255,.07);
      border-radius: 9px;
      background: #18243b;
      color: #c1cde0;
      font-size: 11px;
      line-height: 1.8;
    }

    .assistant-hint {
      color: #91a0b8;
      font-size: 10px;
    }

    .assistant-start {
      display: flex;
      justify-content: space-between;
      padding: 12px 14px;
      border-radius: 7px;
      background: #655cf6;
      color: white;
      font-size: 11px;
      font-weight: 700;
    }

    /* Responsive */

    @media (max-width: 1050px) {
      .hero-section {
        gap: 25px;
        padding-left: 5%;
        padding-right: 5%;
      }

      .navbar {
        padding: 0 5%;
      }

      .workflow-section {
        padding-left: 6%;
        padding-right: 6%;
        gap: 40px;
      }

      .features-section {
        padding-left: 5%;
        padding-right: 5%;
      }
    }

    @media (max-width: 800px) {
      .nav-links {
        display: none;
      }

      .hero-section {
        grid-template-columns: 1fr;
        padding-top: 75px;
        gap: 65px;
      }

      .hero-content {
        max-width: 650px;
      }

      .hero-preview {
        width: 100%;
        max-width: 650px;
        margin: 0 auto;
      }

      .editor-window {
        transform: none;
      }

      .features-grid {
        grid-template-columns: repeat(2,minmax(0,1fr));
      }

      .workflow-section {
        grid-template-columns: 1fr;
        gap: 45px;
      }

      .workflow-intro {
        max-width: 600px;
      }

      .footer {
        flex-wrap: wrap;
      }
    }

    @media (max-width: 540px) {
      .navbar {
        height: 66px;
        padding: 0 18px;
      }

      .brand {
        font-size: 16px;
      }

      .nav-actions {
        gap: 12px;
      }

      .login-link {
        display: none;
      }

      .nav-cta {
        padding: 10px 12px;
        font-size: 11px;
      }

      .hero-section {
        padding: 65px 20px 80px;
      }

      h1 {
        font-size: 43px;
        letter-spacing: -2px;
      }

      .hero-description {
        font-size: 13px;
      }

      .hero-actions {
        align-items: stretch;
        flex-direction: column;
      }

      .primary-button,
      .secondary-button {
        width: 100%;
      }

      .hero-preview {
        padding: 0;
      }

      .floating-top {
        right: -5px;
      }

      .floating-bottom {
        left: -5px;
      }

      .editor-body {
        grid-template-columns: 85px 1fr;
        min-height: 330px;
      }

      .editor-sidebar {
        padding: 15px 5px;
      }

      .sidebar-item {
        padding: 9px 5px;
        font-size: 8px;
      }

      .editor-content {
        padding: 16px 10px;
      }

      .stack-preview {
        gap: 4px;
      }

      .stack-card {
        flex-direction: column;
        align-items: flex-start;
        padding: 7px 5px;
      }

      .stack-card strong {
        font-size: 8px;
      }

      .editor-title {
        font-size: 8px;
      }

      .preview-status {
        font-size: 7px;
      }

      .technology-strip {
        padding-left: 20px;
        padding-right: 20px;
      }

      .technology-list {
        gap: 17px;
      }

      .technology-list span {
        font-size: 11px;
      }

      .features-section {
        padding: 75px 20px;
      }

      .features-grid {
        grid-template-columns: 1fr;
      }

      .feature-card {
        min-height: 200px;
      }

      .workflow-section {
        padding: 75px 20px;
      }

      .workflow-step {
        padding: 17px;
        gap: 13px;
      }

      .cta-section {
        padding: 75px 20px;
      }

      .footer {
        padding: 25px 20px;
        flex-direction: column;
        align-items: flex-start;
      }

      .assistant-button {
        width: 49px;
        height: 49px;
        right: 17px;
        bottom: 17px;
      }

      .assistant-panel {
        width: calc(100% - 34px);
        right: 17px;
        bottom: 77px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        scroll-behavior: auto !important;
        transition-duration: .01ms !important;
        animation-duration: .01ms !important;
      }
    }

/* =====================================
   LIGHT AND DARK THEME SUPPORT
   ===================================== */

/* Main page */

.home-page {
  background: var(--page);
  color: var(--text);
}

/* Hero section */

.hero-section {
  background:
    radial-gradient(
      ellipse at 80% 40%,
      rgba(101, 92, 246, .12),
      transparent 42%
    ),
    var(--page);
}

.hero-description,
.hero-trust p {
  color: var(--muted);
}

/* Announcement */

.announcement {
  background: var(--primary-soft);
  border-color: var(--border);
  color: var(--primary);
}

/* Technology section */

.technology-strip {
  background: var(--surface-secondary);
  border-color: var(--border);
}

.technology-strip > p {
  color: var(--muted);
}

.technology-list span {
  color: var(--text);
}

/* Features section */

.features-section {
  background: var(--page);
}

.section-heading > p {
  color: var(--muted);
}

.feature-card {
  background: var(--surface);
  border-color: var(--border);
  box-shadow: var(--shadow);
}

.feature-card h3 {
  color: var(--text);
}

.feature-card p {
  color: var(--muted);
}

/* Workflow section */

.workflow-section {
  background: var(--surface-secondary);
  border-color: var(--border);
}

.workflow-intro > p {
  color: var(--muted);
}

.workflow-step {
  background: var(--surface);
  border-color: var(--border);
}

.step-content h3 {
  color: var(--text);
}

.step-content p {
  color: var(--muted);
}

/* CTA section */

.cta-section {
  background:
    radial-gradient(
      ellipse at 50% 110%,
      rgba(101, 92, 246, .15),
      transparent 60%
    ),
    var(--page);
}

.cta-content > p {
  color: var(--muted);
}

/* Assistant */

.assistant-panel {
  background: var(--surface);
  border-color: var(--border);
}

.assistant-header {
  background: var(--surface-secondary);
  border-color: var(--border);
}

.assistant-header strong {
  color: var(--text);
}

.assistant-body {
  color: var(--text);
}

.assistant-message {
  background: var(--surface-secondary);
  border-color: var(--border);
  color: var(--text);
}

.assistant-hint {
  color: var(--muted);
}

/* Smooth theme transition */
:host {
  display: block;
  min-height: 100%;
  color: var(--text, #15243b);
  background: var(--page, #f4f7fb);
}

.home-page {
  min-height: 100%;
  color: var(--text, #15243b);
  background: var(--page, #f4f7fb);
}

.home-page .section,
.home-page .feature-card,
.home-page .workflow-card {
  color: var(--text, #15243b);
}

.home-page .feature-card,
.home-page .workflow-card {
  background: var(--surface, #ffffff);
  border: 1px solid var(--border, #dce4ef);
}

.home-page .muted,
.home-page .section-description {
  color: var(--muted, #64748b);
}

.home-page .hero-section,
.home-page .cta-section {
  background: var(--surface-secondary, #eef3fb);
}

.home-page a:focus-visible,
.home-page button:focus-visible {
  outline: 3px solid var(--primary, #3986ff);
  outline-offset: 3px;
}

@media (max-width: 768px) {
  .home-page .features-grid,
  .home-page .workflow-grid {
    grid-template-columns: 1fr;
  }

  .home-page .hero-section {
    padding: 24px 16px;
  }
}
.home-page,
.home-page section,
.feature-card,
.workflow-step,
.assistant-panel,
.assistant-header,
.assistant-message {
  transition:
    background .25s ease,
    color .25s ease,
    border-color .25s ease;
}

  `]
})
export class HomeComponent {
  currentYear = new Date().getFullYear();
  assistantOpen = false;

  toggleAssistant(): void {
    this.assistantOpen = !this.assistantOpen;
  }
}
