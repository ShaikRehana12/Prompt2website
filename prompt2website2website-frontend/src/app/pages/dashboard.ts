import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { finalize, map, Subscription, TimeoutError } from 'rxjs';
import {
  apiErrorMessage,
  AuthApiService,
  displayUserInitial,
  displayUserName,
} from '../serivces/auth';
import { GeneratedProject, ProjectColorPalette, ProjectService } from '../serivces/project';
import { UiFeedbackService } from '../serivces/ui-feedback';
import { TechLogoComponent } from '../shared/tech-logo';
import { createProjectZip, databaseSchemaText, ProjectZipEntry } from '../shared/project-zip';

type WorkspacePage = 'dashboard' | 'create' | 'history' | 'architecture';
type StackGroup = 'front' | 'back' | 'db';
type PaletteChoice = 'prompt' | 'default' | 'ocean' | 'forest' | 'sunset' | 'monochrome' | 'custom';

interface PaletteOption {
  choice: PaletteChoice;
  label: string;
  description: string;
  requestName?: string;
  colors?: readonly [string, string, string];
}

interface ProjectStack {
  front: string;
  back: string;
  db: string;
}

interface GeneratedCodeFile {
  path: string;
  language?: string;
  content: string;
}

interface ParsedAiPlan {
  projectName?: string;
  description?: string;
  modules?: string[];
  features?: string[];
  fileStructure?: string[];
  apis?: { method: string; endpoint: string; description: string }[];
  entities?: { name: string; fields: string[] }[];
  databaseSchemaSql?: unknown;
  databaseSchema?: unknown;
  files?: GeneratedCodeFile[];
  previewHtml?: string;
}

interface Project {
  id: number;
  name: string;
  prompt: string;
  stack: ProjectStack;
  date: string;
  updatedAt?: string;
  generatedPlan?: string | ParsedAiPlan;
}

interface StackOption {
  name: string;
  description: string;
}

interface StackChoiceGroup {
  key: StackGroup;
  title: string;
  subtitle: string;
  options: StackOption[];
}

interface ProjectFile {
  path: string;
  name: string;
  folder: boolean;
  depth: number;
  content?: string;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TechLogoComponent],
  template: `
    <div class="workspace-shell">
      <aside class="sidebar">
        <div class="nav-caption">PROJECT STUDIO</div>

        <nav class="nav-list" aria-label="Workspace navigation">
          <button
            type="button"
            class="nav-link"
            [class.active]="activePage === 'dashboard' && !generating"
            (click)="navigate('dashboard')"
          >
            <span class="nav-icon">⌂</span><span>Overview</span>
          </button>

          <button
            type="button"
            class="nav-link"
            [class.active]="activePage === 'create'"
            (click)="navigate('create')"
          >
            <span class="nav-icon">＋</span><span>Create project</span>
          </button>

          <button
            type="button"
            class="nav-link"
            [class.active]="activePage === 'history'"
            (click)="navigate('history')"
          >
            <span class="nav-icon">◷</span><span>Project history</span>
          </button>

          <button
            type="button"
            class="nav-link"
            [class.active]="activePage === 'architecture'"
            [disabled]="!currentProject"
            (click)="navigate('architecture')"
          >
            <span class="nav-icon">⌘</span><span>Architecture</span>
          </button>
        </nav>

        <div class="sidebar-bottom">
          <div class="engine-card">
            <span class="status-dot"></span>
            <div>
              <strong>AI Generation</strong>
              <small>Provider checked on request</small>
            </div>
          </div>

          <a class="sidebar-home" routerLink="/">← Back to website</a>
        </div>
      </aside>

      <main class="main-area">
        <header class="topbar">
          <div>
            <div class="breadcrumb">Workspace <span>/</span> {{ pageTitle }}</div>
            <div class="topbar-title">
              {{ generating ? 'Generating project' : pageTitle }}
            </div>
          </div>

          <div class="topbar-actions">
            <span class="environment-pill">
              <span class="status-dot"></span> Live AI Studio
            </span>

            <div class="user-chip">
              <span class="avatar">{{ userInitials }}</span>
              <span class="user-name">{{ userName }}</span>
            </div>
          </div>
        </header>

        <div class="content">
          @if (generating) {
            <section class="generation-view">
              <div class="generation-orb" aria-hidden="true">✦</div>
              <div class="eyebrow">BUILDING YOUR PROJECT</div>
              <h1>{{ projectName }}</h1>
              <p class="subheading">
                Your requirements are being sent to the generation service. This can take a little while;
                the backend returns the project when it is complete.
              </p>

              <div class="generation-stack" aria-label="Selected technology stack">
                <span class="generation-tech"><app-tech-logo class="tech-logo" [technology]="stack.front"></app-tech-logo>{{ stack.front }}</span><span aria-hidden="true">→</span>
                <span class="generation-tech"><app-tech-logo class="tech-logo" [technology]="stack.back"></app-tech-logo>{{ stack.back }}</span><span aria-hidden="true">→</span>
                <span class="generation-tech"><app-tech-logo class="tech-logo" [technology]="stack.db"></app-tech-logo>{{ stack.db }}</span>
              </div>

              <div class="panel generation-panel">
                <div class="generation-status">
                  <span class="generation-status-dot"></span>
                  <div>
                    <strong role="status" aria-live="polite">{{ generationStatus }}</strong>
                    <small>Elapsed {{ generationElapsedSeconds }}s · Generation may take a moment</small>
                  </div>
                </div>

                <div
                  class="progress-track"
                  role="progressbar"
                  aria-label="Project generation"
                  aria-valuetext="Waiting for the single project response from the backend"
                >
                  <div class="progress-fill indeterminate"></div>
                </div>

                <p class="generation-transport-note">
                  Generation uses one backend request. Files arrive together when it completes; no percentage
                  or file-stream progress is available. The backend may continue processing after cancellation.
                </p>
                <button class="button button-secondary generation-cancel" type="button" (click)="cancelGeneration()">
                  Cancel generation
                </button>
              </div>
            </section>
          } @else {
            @if (activePage === 'dashboard') {
              <section class="page-section">
                <div class="page-intro">
                  <div>
                    <div class="eyebrow">YOUR DEVELOPMENT WORKSPACE</div>
                    <h1>Turn ideas into <span>software.</span></h1>
                    <p class="subheading">
                      Plan your next application, choose your stack, and generate real full-stack source code and UI previews.
                    </p>
                  </div>

                  <button class="button button-primary" type="button" (click)="startNewProject()">
                    ＋ New project
                  </button>
                </div>

                <div class="hero-card">
                  <div class="hero-content">
                    <div class="hero-kicker">✦ AI-POWERED FULL-STACK GENERATOR</div>
                    <h2>
                      Your idea is the starting point.<br />
                      <span>We generate the architecture & code.</span>
                    </h2>
                    <p>
                      Describe what you want to build. Configure your frontend, backend, and database to generate runnable code and a live UI preview.
                    </p>
                    <button class="button button-light" type="button" (click)="startNewProject()">
                      Start building <span>→</span>
                    </button>
                  </div>

                  <div class="hero-visual">
                    <div class="visual-window">
                      <div class="window-bar">
                        <i></i><i></i><i></i><span>project.config.ts</span>
                      </div>

                      <div class="visual-code">
                        <div><b>01</b><span class="code-purple">const</span> project = {{ '{' }}</div>
                        <div><b>02</b>&nbsp; frontend: <span class="code-green">'Angular'</span>,</div>
                        <div><b>03</b>&nbsp; backend: <span class="code-green">'Spring Boot'</span>,</div>
                        <div><b>04</b>&nbsp; database: <span class="code-green">'MySQL'</span></div>
                        <div><b>05</b>{{ '}' }};</div>
                      </div>

                      <div class="visual-footer">
                        <span class="status-dot"></span> AI code synthesis active
                      </div>
                    </div>

                    <div class="floating-chip chip-top">✦ Real source code files</div>
                    <div class="floating-chip chip-bottom">⌘ Interactive UI preview</div>
                  </div>
                </div>

                <div class="section-title-row">
                  <div>
                    <div class="eyebrow">AT A GLANCE</div>
                    <h2>Studio overview</h2>
                  </div>
                </div>

                <div class="stats-grid">
                  <article class="stat-card">
                    <div class="stat-icon icon-blue">▤</div>
                    <div class="stat-label">Total projects</div>
                    <strong>{{ projects.length }}</strong>
                    <small>Synced with workspace</small>
                  </article>

                  <article class="stat-card">
                    <div class="stat-icon icon-violet">⌘</div>
                    <div class="stat-label">Stack options</div>
                    <strong>{{ technologyCount }}</strong>
                    <small>Across 3 categories</small>
                  </article>

                  <article class="stat-card">
                    <div class="stat-icon icon-green">✓</div>
                    <div class="stat-label">AI provider status</div>
                    <strong class="ready-text">On request</strong>
                    <small>Availability is verified during generation</small>
                  </article>
                </div>

                <div class="section-title-row recent-heading">
                  <div>
                    <div class="eyebrow">PICK UP WHERE YOU LEFT OFF</div>
                    <h2>Recent projects</h2>
                  </div>

                  <button class="text-button" type="button" (click)="navigate('history')">
                    View all projects →
                  </button>
                </div>

                <div class="panel recent-panel">
                  @if (recentProjects.length === 0) {
                    <div class="empty-state">
                      <div class="empty-icon">▤</div>
                      <strong>Your workspace is ready for its first project</strong>
                      <p>Create a project to generate its full-stack code, schema, and live UI preview.</p>
                      <button class="button button-primary" type="button" (click)="startNewProject()">
                        Create your first project
                      </button>
                    </div>
                  } @else {
                    @for (project of recentProjects; track project.id) {
                      <div class="project-row">
                        <div class="project-symbol">⌘</div>

                        <div class="project-info">
                          <strong>{{ project.name }}</strong>
                          <span>
                            {{ project.stack.front }} <i>·</i>
                            {{ project.stack.back }} <i>·</i>
                            {{ project.stack.db }}
                          </span>
                        </div>

                        <span class="project-date">{{ project.date }}</span>

                        <button class="button button-quiet" type="button" (click)="openProject(project)">
                          Open project <span>→</span>
                        </button>
                      </div>
                    }
                  }
                </div>

                <div class="section-title-row how-heading">
                  <div>
                    <div class="eyebrow">A SIMPLE WORKFLOW</div>
                    <h2>From concept to codebase</h2>
                  </div>
                </div>

                <div class="steps-grid">
                  <article class="step-card">
                    <span class="step-number">01</span>
                    <div class="step-icon">✍</div>
                    <h3>Describe</h3>
                    <p>Explain your application, its users, and the features you need.</p>
                  </article>

                  <article class="step-card">
                    <span class="step-number">02</span>
                    <div class="step-icon">⚙</div>
                    <h3>Configure</h3>
                    <p>Choose the frontend, backend, and database for your solution.</p>
                  </article>

                  <article class="step-card">
                    <span class="step-number">03</span>
                    <div class="step-icon">⌘</div>
                    <h3>Explore & Export</h3>
                    <p>Inspect generated source code, interact with the live UI preview, and download the ZIP.</p>
                  </article>
                </div>
              </section>
            }

            @if (activePage === 'create') {
              <section class="page-section narrow-section">
                <div class="eyebrow">PROJECT SETUP</div>
                <h1>Create a new project</h1>
                <p class="subheading">
                  A few details are all our AI engine needs to generate your full-stack codebase.
                </p>

                <div class="wizard-progress">
                  <div class="wizard-step" [class.active]="createStep === 1" [class.done]="createStep > 1">
                    <span>1</span>
                    <div>
                      <strong>Project details</strong>
                      <small>Describe your idea</small>
                    </div>
                  </div>

                  <div class="wizard-line" [class.done]="createStep > 1"></div>

                  <div class="wizard-step" [class.active]="createStep === 2" [class.done]="createStep > 2">
                    <span>2</span>
                    <div>
                      <strong>Technology stack</strong>
                      <small>Choose your tools</small>
                    </div>
                  </div>

                  <div class="wizard-line" [class.done]="createStep > 2"></div>

                  <div class="wizard-step" [class.active]="createStep === 3">
                    <span>3</span>
                    <div>
                      <strong>Review</strong>
                      <small>Generate with AI</small>
                    </div>
                  </div>
                </div>

                @if (createStep === 1) {
                  <div class="panel form-panel">
                    <div class="form-heading">
                      <span class="form-step-label">STEP 01</span>
                      <h2>Tell us about your idea</h2>
                      <p>Give your project a name and describe the problem it should solve.</p>
                    </div>

                    <label for="projectName">Project name</label>
                    <input
                      id="projectName"
                      name="projectName"
                      class="field"
                      [(ngModel)]="projectName"
                      maxlength="80"
                      placeholder="e.g. Hospital Appointment & Patient Portal"
                    />
                    <div class="field-meta">
                      <span>Choose a clear, memorable name.</span>
                      <span>{{ projectName.length }}/80</span>
                    </div>

                    <label for="projectPrompt">Project requirements</label>
                    <textarea
                      id="projectPrompt"
                      name="projectPrompt"
                      class="field textarea-field"
                      rows="7"
                      maxlength="3000"
                      [(ngModel)]="prompt"
                      placeholder="Describe the users, key features, database entities, and expected workflow..."
                    ></textarea>
                    <div class="field-meta">
                      <span>Be specific about modules, roles, and pages for richer AI code generation.</span>
                      <span>{{ prompt.length }}/3000</span>
                    </div>

                    <div class="sample-area">
                      <strong>Need a starting point?</strong>

                      <div class="sample-buttons">
                        <button
                          class="sample-button"
                          type="button"
                          (click)="useSample('Student Management System', 'Build a Student Management System with student registration, course enrollment, marks management, attendance tracking, and an admin analytics dashboard.')"
                        >
                          Student management
                        </button>

                        <button
                          class="sample-button"
                          type="button"
                          (click)="useSample('E-commerce Platform', 'Build an e-commerce platform with product catalog, category filters, shopping cart, customer authentication, order tracking, and an admin inventory dashboard.')"
                        >
                          E-commerce
                        </button>

                        <button
                          class="sample-button"
                          type="button"
                          (click)="useSample('Task Management App', 'Build a task management application with user login, kanban task boards, priority tags, due dates, status tracking, and team collaboration.')"
                        >
                          Task manager
                        </button>
                      </div>
                    </div>

                    @if (formError) {
                      <p class="form-error" role="alert">{{ formError }}</p>
                    }

                    <div class="form-actions">
                      <span class="small">Your progress is kept while you work.</span>
                      <button class="button button-primary" type="button" (click)="goToStep(2)">
                        Choose technology <span>→</span>
                      </button>
                    </div>
                  </div>
                }

                @if (createStep === 2) {
                  <div class="panel form-panel">
                    <div class="form-heading">
                      <span class="form-step-label">STEP 02</span>
                      <h2>Choose your technology stack</h2>
                      <p>The AI will generate code files tailored specifically to these technologies.</p>
                    </div>

                    @for (group of choiceGroups; track group.key) {
                      <div class="choice-group">
                        <div class="choice-group-heading">
                          <div>
                            <h3>{{ group.title }}</h3>
                            <p>{{ group.subtitle }}</p>
                          </div>
                          <span class="selected-count">1 selected</span>
                        </div>

                        <div class="choice-grid">
                          @for (option of group.options; track option.name) {
                            <button
                              type="button"
                              class="choice-card"
                              [class.selected]="stack[group.key] === option.name"
                              [attr.aria-pressed]="stack[group.key] === option.name"
                              (click)="setStack(group.key, option.name)"
                            >
                              <app-tech-logo class="choice-icon tech-logo" [technology]="option.name"></app-tech-logo>
                              <span class="choice-copy">
                                <strong>{{ option.name }}</strong>
                                <small>{{ option.description }}</small>
                              </span>
                              <span class="choice-radio">
                                {{ stack[group.key] === option.name ? '✓' : '' }}
                              </span>
                            </button>
                          }
                        </div>
                      </div>
                    }

                    <fieldset class="palette-selector" aria-describedby="palette-help">
                      <legend>Color palette</legend>
                      <p id="palette-help">
                        This affects the generated website only, not the Prompt2Website dashboard theme.
                      </p>
                      <div class="palette-grid">
                        @for (option of paletteOptions; track option.choice) {
                          <label
                            class="palette-card"
                            [class.selected]="paletteChoice === option.choice"
                          >
                            <input
                              type="radio"
                              name="paletteChoice"
                              [value]="option.choice"
                              [(ngModel)]="paletteChoice"
                            />
                            <span class="palette-card-content">
                              <strong>{{ option.label }}</strong>
                              <small>{{ option.description }}</small>
                              @if (option.choice === 'prompt') {
                                <span class="palette-prompt-note">Colors guided by your requirements</span>
                              } @else {
                                <span class="palette-swatches">
                                  @for (color of paletteSwatches(option.choice); track $index) {
                                    <span
                                      class="palette-swatch"
                                      role="img"
                                      [style.background-color]="color"
                                      [attr.aria-label]="paletteSwatchNames[$index] + ' ' + color"
                                    ></span>
                                  }
                                </span>
                              }
                            </span>
                          </label>
                        }
                      </div>

                      @if (paletteChoice === 'custom') {
                        <div class="custom-palette-fields" aria-label="Custom palette colors">
                          <label for="palettePrimary">
                            <span>Primary</span>
                            <input
                              id="palettePrimary"
                              name="palettePrimary"
                              type="color"
                              [(ngModel)]="customPalette.primary"
                            />
                            <code>{{ customPalette.primary }}</code>
                          </label>
                          <label for="paletteSecondary">
                            <span>Secondary</span>
                            <input
                              id="paletteSecondary"
                              name="paletteSecondary"
                              type="color"
                              [(ngModel)]="customPalette.secondary"
                            />
                            <code>{{ customPalette.secondary }}</code>
                          </label>
                          <label for="paletteAccent">
                            <span>Accent</span>
                            <input
                              id="paletteAccent"
                              name="paletteAccent"
                              type="color"
                              [(ngModel)]="customPalette.accent"
                            />
                            <code>{{ customPalette.accent }}</code>
                          </label>
                        </div>
                      }

                      @if (palettePreviewColors; as previewColors) {
                        <div
                          class="palette-sample"
                          role="img"
                          [attr.aria-label]="'Sample website colors for ' + selectedPaletteLabel"
                        >
                          <div class="palette-sample-header" [style.background-color]="previewColors[0]"></div>
                          <div class="palette-sample-body" [style.background-color]="previewColors[1]">
                            <span class="palette-sample-line"></span>
                            <span class="palette-sample-action" [style.background-color]="previewColors[2]"></span>
                          </div>
                        </div>
                      } @else {
                        <p class="palette-prompt-preview">
                          The sample colors will be inferred from your project requirements.
                        </p>
                      }
                    </fieldset>

                    @if (formError) {
                      <p class="form-error" role="alert">{{ formError }}</p>
                    }

                    <div class="form-actions">
                      <button class="button button-secondary" type="button" (click)="goToStep(1)">
                        ← Back
                      </button>

                      <button class="button button-primary" type="button" (click)="goToStep(3)">
                        Review configuration <span>→</span>
                      </button>
                    </div>
                  </div>
                }

                @if (createStep === 3) {
                  <div class="panel form-panel">
                    <div class="form-heading">
                      <span class="form-step-label">STEP 03</span>
                      <h2>Review your configuration</h2>
                      <p>Confirm your stack and prompt to generate real full-stack code and a live UI preview.</p>
                    </div>

                    <div class="review-block">
                      <div class="review-label">PROJECT NAME</div>
                      <strong class="review-name">{{ projectName }}</strong>
                    </div>

                    <div class="review-block">
                      <div class="review-label">PROJECT REQUIREMENTS</div>
                      <p class="review-prompt">{{ prompt }}</p>
                    </div>

                    <div class="review-block">
                      <div class="review-label">SELECTED TECHNOLOGIES</div>

                      <div class="stack-summary">
                        <div><small>FRONTEND</small><span class="summary-tech"><app-tech-logo class="tech-logo summary-tech-logo" [technology]="stack.front"></app-tech-logo><strong>{{ stack.front }}</strong></span></div>
                        <div><small>BACKEND</small><span class="summary-tech"><app-tech-logo class="tech-logo summary-tech-logo" [technology]="stack.back"></app-tech-logo><strong>{{ stack.back }}</strong></span></div>
                        <div><small>DATABASE</small><span class="summary-tech"><app-tech-logo class="tech-logo summary-tech-logo" [technology]="stack.db"></app-tech-logo><strong>{{ stack.db }}</strong></span></div>
                      </div>
                    </div>

                    <div class="review-block">
                      <div class="review-label">WEBSITE COLOR PALETTE</div>
                      <strong class="palette-review-name">{{ selectedPaletteLabel }}</strong>
                      @if (palettePreviewColors; as previewColors) {
                        <span class="palette-swatches palette-review-swatches" aria-hidden="true">
                          @for (color of previewColors; track $index) {
                            <span class="palette-swatch" [style.background-color]="color"></span>
                          }
                        </span>
                      } @else {
                        <p class="palette-review-prompt">Colors guided by your project requirements.</p>
                      }
                    </div>

                    @if (formError) {
                      <p class="form-error" role="alert">{{ formError }}</p>
                    }

                    <div class="form-actions">
                      <button class="button button-secondary" type="button" (click)="goToStep(2)">
                        ← Edit stack
                      </button>

                      @if (editingProjectId !== null) {
                        <button class="button button-secondary" type="button" (click)="cancelEdit()">Cancel edit</button>
                      }
                      <button
                        class="button button-primary"
                        type="button"
                        [disabled]="generating"
                        (click)="generate()"
                      >
                        {{ editingProjectId !== null ? '✦ Regenerate with AI' : '✦ Generate full-stack project' }}
                      </button>
                    </div>
                  </div>
                }
              </section>
            }

            @if (activePage === 'history') {
              <section class="page-section">
                <div class="page-intro">
                  <div>
                    <div class="eyebrow">YOUR WORK</div>
                    <h1>Project history</h1>
                    <p class="subheading">Manage the AI-generated applications you've created.</p>
                  </div>
                  <button class="button button-primary" type="button" (click)="startNewProject()">
                    ＋ New project
                  </button>
                </div>

                <div class="panel history-panel">
                  <div class="history-toolbar">
                    <div>
                      <h2>All projects</h2>
                      <p>{{ projects.length }} saved {{ projects.length === 1 ? 'project' : 'projects' }}</p>
                    </div>
                    <input class="history-search" type="search" aria-label="Search projects"
                      placeholder="Search by project name or technology..." [(ngModel)]="projectSearch" />
                  </div>

                  @if (projects.length === 0) {
                    <div class="empty-state">
                      <div class="empty-icon">◷</div>
                      <strong>No projects yet</strong>
                      <p>Your generated projects will appear here.</p>
                      <button class="button button-primary" type="button" (click)="startNewProject()">Create a project</button>
                    </div>
                  } @else if (filteredProjects.length === 0) {
                    <div class="empty-state">
                      <div class="empty-icon">⌕</div>
                      <strong>No matching projects</strong>
                      <p>Try another project name or technology.</p>
                    </div>
                  } @else {
                    @for (project of filteredProjects; track project.id) {
                      <div class="history-row">
                        <div class="project-symbol">⌘</div>
                        <div class="project-info">
                          <strong>{{ project.name }}</strong>
                          <span>{{ project.stack.front }} · {{ project.stack.back }} · {{ project.stack.db }}</span>
                        </div>
                        <span class="history-date">{{ project.updatedAt || project.date }}</span>
                        <div class="history-actions">
                          <button class="button button-secondary" type="button" (click)="openProject(project)">View</button>
                          <button class="button button-secondary" type="button" (click)="editProject(project)">Edit</button>
                          <button class="button button-secondary" type="button" (click)="duplicateProject(project)">Duplicate</button>
                          <button class="button button-danger" type="button" (click)="deleteProject(project)">Delete</button>
                        </div>
                      </div>
                    }
                  }
                </div>
              </section>
            }

            @if (activePage === 'architecture') {
              @if (currentProject; as project) {
                <section class="page-section">
                  <div class="architecture-top">
                    <div>
                      <div class="eyebrow">AI GENERATED CODEBASE</div>
                      <h1>{{ project.name }}</h1>
                      <p class="subheading">Complete full-stack structure, source files, API contracts, and live UI preview.</p>
                    </div>

                    <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                      <button class="button button-secondary" type="button" (click)="exportJson()">
                        ↓ Export JSON
                      </button>
                      <button
                        class="button button-primary"
                        type="button"
                        [disabled]="zipDownloading || !parsedPlan"
                        (click)="downloadProjectZip()"
                      >
                        {{ zipDownloading ? 'Preparing ZIP…' : '↓ Download Full ZIP' }}
                      </button>
                    </div>
                  </div>
                  @if (zipDownloadError) {
                    <p class="form-error" role="alert">{{ zipDownloadError }}</p>
                  }

                  <div class="panel architecture-summary">
                    <div>
                      <span>PROJECT DESCRIPTION</span>
                      <p>{{ project.prompt }}</p>
                    </div>

                    <div class="stack-summary">
                      <div><small>FRONTEND</small><span class="summary-tech"><app-tech-logo class="tech-logo summary-tech-logo" [technology]="project.stack.front"></app-tech-logo><strong>{{ project.stack.front }}</strong></span></div>
                      <div><small>BACKEND</small><span class="summary-tech"><app-tech-logo class="tech-logo summary-tech-logo" [technology]="project.stack.back"></app-tech-logo><strong>{{ project.stack.back }}</strong></span></div>
                      <div><small>DATABASE</small><span class="summary-tech"><app-tech-logo class="tech-logo summary-tech-logo" [technology]="project.stack.db"></app-tech-logo><strong>{{ project.stack.db }}</strong></span></div>
                    </div>
                  </div>

                  <!-- Project Structure & Code Viewer -->
                  <div class="architecture-layout">
                    <section class="panel file-panel">
                      <div class="panel-heading">
                        <div>
                          <h2>Project structure</h2>
                          <p>{{ generatedFileCount }} files generated for {{ project.stack.front }} + {{ project.stack.back }}</p>
                        </div>
                      </div>

                      <div class="file-tree">
                        @for (file of dynamicFiles; track file.path) {
                          @if (file.folder) {
                            <div
                              class="file-item folder-item"
                              [style.padding-left.px]="12 + file.depth * 14"
                            >
                              <span aria-hidden="true">📁</span>{{ file.name }}
                            </div>
                          } @else {
                            <button
                              type="button"
                              class="file-item"
                              [class.file-selected]="selectedFilePath === file.path"
                              [attr.aria-current]="selectedFilePath === file.path ? 'page' : null"
                              [style.padding-left.px]="12 + file.depth * 14"
                              [title]="file.path"
                              (click)="selectFile(file)"
                            >
                              <span aria-hidden="true">📄</span>{{ file.name }}
                            </button>
                          }
                        }
                      </div>
                    </section>

                    <section class="panel code-panel">
                      <div class="code-toolbar">
                        <div>
                          <span class="file-indicator">●</span>
                          <strong>{{ selectedFilePath }}</strong>
                        </div>

                        <button type="button" class="button button-quiet" (click)="copyActiveFile()">
                          {{ codeCopied ? '✓ Copied' : 'Copy code' }}
                        </button>
                      </div>

                      <pre class="code-preview"><code [innerHTML]="highlightedCode"></code></pre>
                    </section>
                  </div>

                  <!-- Generated REST APIs & Database Schema (when available from AI) -->
                  @if (parsedPlan?.apis?.length || parsedPlan?.databaseSchemaSql || parsedPlan?.databaseSchema) {
                    <div class="architecture-layout" style="margin-top: 16px; grid-template-columns: 1fr 1fr;">
                      @if (parsedPlan?.apis?.length) {
                        <section class="panel" style="padding: 18px;">
                          <div class="panel-heading" style="padding: 0 0 12px; margin-bottom: 12px;">
                            <div>
                              <h2>Generated REST API Endpoints</h2>
                              <p>{{ project.stack.back }} controller routes</p>
                            </div>
                          </div>
                          <div style="display: grid; gap: 8px;">
                            @for (api of parsedPlan?.apis; track api.endpoint) {
                              <div style="padding: 10px; border: 1px solid var(--border, #d9e3ef); border-radius: 8px; background: var(--page, #f5f8fc);">
                                <strong style="color: var(--blue, #1649a6); font-size: 11px;">{{ api.method }} {{ api.endpoint }}</strong>
                                <p style="margin: 4px 0 0; font-size: 11px; color: var(--muted, #60728a);">{{ api.description }}</p>
                              </div>
                            }
                          </div>
                        </section>
                      }

                      @if (parsedPlan?.databaseSchemaSql || parsedPlan?.databaseSchema) {
                        <section class="panel" style="padding: 18px;">
                          <div class="panel-heading" style="padding: 0 0 12px; margin-bottom: 12px;">
                            <div>
                              <h2>{{ project.stack.db === 'MongoDB' ? 'Document Schema' : 'Database Schema' }} ({{ project.stack.db }})</h2>
                              <p>{{ project.stack.db === 'MongoDB' ? 'Generated document shape and indexes' : 'Generated tables and relationships' }}</p>
                            </div>
                          </div>
                          <pre class="code-preview" style="min-height: 180px;">{{ databaseSchemaPreview }}</pre>
                        </section>
                      }
                    </div>
                  }

                  <section class="panel architecture-flow-panel">
                    <div class="panel-heading">
                      <div>
                        <h2>Application architecture</h2>
                        <p>High-level request and data flow</p>
                      </div>
                    </div>

                    <div class="architecture-flow">
                      <div class="flow-node">
                        <span class="flow-icon">▣</span>
                        <small>PRESENTATION</small>
                        <strong>{{ project.stack.front }}</strong>
                        <p>User interface</p>
                      </div>

                      <span class="flow-arrow">→</span>

                      <div class="flow-node">
                        <span class="flow-icon">⇄</span>
                        <small>COMMUNICATION</small>
                        <strong>REST API</strong>
                        <p>HTTP / JSON</p>
                      </div>

                      <span class="flow-arrow">→</span>

                      <div class="flow-node">
                        <span class="flow-icon">⚙</span>
                        <small>APPLICATION</small>
                        <strong>{{ project.stack.back }}</strong>
                        <p>Business logic</p>
                      </div>

                      <span class="flow-arrow">→</span>

                      <div class="flow-node">
                        <span class="flow-icon">▤</span>
                        <small>PERSISTENCE</small>
                        <strong>{{ project.stack.db }}</strong>
                        <p>Data storage</p>
                      </div>
                    </div>
                  </section>

                  <!-- Realistic Interactive Live UI Preview -->
                  <section class="panel sample-ui-panel">
                    <div class="panel-heading sample-ui-heading" style="display: flex; justify-content: space-between; align-items: center;">
                      <div>
                        <h2>Live Realistic UI Preview</h2>
                        <p>Interactive frontend rendered from your AI-generated application blueprint.</p>
                      </div>
                      <span class="preview-label">{{ safePreviewHtml ? 'GENERATED PROJECT PREVIEW' : 'PREVIEW UNAVAILABLE' }}</span>
                    </div>

                    @if (safePreviewHtml) {
                      <div style="border: 1px solid var(--border, #d9e3ef); border-radius: 12px; overflow: hidden; background: #fff;">
                        <iframe
                          [srcdoc]="safePreviewHtml"
                          sandbox="allow-scripts"
                          style="width: 100%; height: 620px; border: 0; display: block; background: #ffffff;"
                          title="Generated Application UI Preview"
                        ></iframe>
                      </div>
                    } @else {
                      <div class="preview-unavailable" role="status">
                        This saved project has no generated preview HTML. Generate a new project to create a prompt-specific preview.
                      </div>
                    }
                  </section>

                  <div class="bottom-actions">
                    <button class="button button-primary" type="button" (click)="startNewProject()">
                      ＋ Create another project
                    </button>

                    <button class="button button-secondary" type="button" (click)="navigate('history')">
                      View project history →
                    </button>
                  </div>
                </section>
              } @else {
                <div class="panel empty-state">
                  <strong>No project selected</strong>
                  <p>Create a project to explore its architecture.</p>
                  <button class="button button-primary" type="button" (click)="startNewProject()">
                    Create project
                  </button>
                </div>
              }
            }
          }

          <footer class="workspace-footer">
            <span>Prompt2Website <i>·</i> AI Developer Studio</span>
            <span>AI provider status is confirmed during generation</span>
          </footer>
        </div>
      </main>

      <button
        class="assistant-button"
        type="button"
        [attr.aria-expanded]="chatOpen"
        [attr.aria-label]="chatOpen ? 'Close project assistant' : 'Open project assistant'"
        (click)="toggleAssistant()"
      >
        {{ chatOpen ? '×' : '✦' }}
      </button>

      @if (chatOpen) {
        <section class="assistant-panel" aria-label="Project assistant">
          <header class="assistant-header">
            <span class="assistant-avatar">✦</span>

            <div class="assistant-heading">
              <strong>Project Assistant</strong>
              <small><span class="live-dot"></span> Ready to help</small>
            </div>

            <button
              class="assistant-close"
              type="button"
              aria-label="Close assistant"
              (click)="toggleAssistant()"
            >
              ×
            </button>
          </header>

          <div class="assistant-body">
            <div class="assistant-message">
              Hi{{ userName !== 'User' ? ', ' + userName : '' }}! Tell me what you’re
              planning to build. I can help you organize your idea.
            </div>

            @for (message of chatMessages; track message.id) {
              <div
                class="assistant-message"
                [class.user-message]="message.role === 'user'"
                [class.assistant-reply]="message.role === 'assistant'"
              >
                {{ message.text }}
              </div>
            }

            @if (chatWaiting) {
              <div class="assistant-message assistant-reply typing-indicator">
                Assistant is thinking…
              </div>
            }
          </div>

          <form class="assistant-form" (ngSubmit)="sendChatMessage()">
            <input
              name="chatMessage"
              [(ngModel)]="chatMessage"
              placeholder="Describe your idea..."
              aria-label="Message the project assistant"
              autocomplete="off"
            />

            <button
              type="submit"
              aria-label="Send message"
              [disabled]="!chatMessage.trim() || chatWaiting"
            >
              ➤
            </button>
          </form>

          <p class="assistant-disclaimer">
            AI Architect Assistant · Suggests modules, APIs & stack choices.
          </p>
        </section>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: inherit;
      color: var(--text, #10233f);
      --blue: var(--primary, #1649a6);
      --blue-soft: var(--primary-soft, #e8f0ff);
    }

    * {
      box-sizing: border-box;
    }

    .workspace-shell {
      min-height: 100vh;
      display: flex;
      background: var(--page, #f5f8fc);
    }

    .sidebar {
      position: sticky;
      top: 0;
      display: flex;
      flex-direction: column;
      width: 250px;
      height: 100vh;
      flex: 0 0 250px;
      padding: 25px 17px 18px;
      background: var(--surface, #fff);
      border-right: 1px solid var(--border, #d9e3ef);
    }

    .nav-caption {
      margin: 0 10px 11px;
      color: var(--muted, #60728a);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.3px;
    }

    .nav-list {
      display: grid;
      gap: 5px;
    }

    .nav-link {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 12px 13px;
      border: 0;
      border-radius: 9px;
      background: transparent;
      color: var(--muted, #60728a);
      text-align: left;
      font: inherit;
      font-size: 12px;
      font-weight: 650;
      cursor: pointer;
      transition: 0.2s;
    }

    .nav-link:hover {
      background: var(--surface-muted, #edf3fa);
      color: var(--text, #10233f);
    }

    .nav-link.active {
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
    }

    .nav-link:disabled {
      background: var(--surface-secondary, #edf3fa);
      color: var(--subtle, #8796aa);
      cursor: not-allowed;
    }

    .nav-icon {
      width: 19px;
      text-align: center;
      font-size: 17px;
    }

    .sidebar-bottom {
      margin-top: auto;
    }

    .engine-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 10px;
      background: var(--page, #f5f8fc);
    }

    .engine-card strong,
    .engine-card small {
      display: block;
    }

    .engine-card strong {
      font-size: 10px;
    }

    .engine-card small {
      margin-top: 4px;
      color: var(--muted, #60728a);
      font-size: 9px;
    }

    .status-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      flex: 0 0 8px;
      border-radius: 50%;
      background: #22b573;
    }

    .engine-card .status-dot {
      background: #94a3b8;
    }

    .sidebar-home {
      display: block;
      margin: 17px 9px 0;
      color: var(--muted, #60728a);
      font-size: 10px;
      text-decoration: none;
    }

    .sidebar-home:hover {
      color: var(--blue, #1649a6);
    }

    .main-area {
      min-width: 0;
      flex: 1;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 76px;
      padding: 13px 34px;
      border-bottom: 1px solid var(--border, #d9e3ef);
      background: var(--surface, #fff);
    }

    .breadcrumb {
      color: var(--muted, #60728a);
      font-size: 10px;
    }

    .breadcrumb span {
      padding: 0 6px;
      color: #9aa9bc;
    }

    .topbar-title {
      margin-top: 5px;
      font-size: 15px;
      font-weight: 800;
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 17px;
    }

    .environment-pill {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 7px 10px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 30px;
      color: var(--muted, #60728a);
      font-size: 9px;
      font-weight: 650;
    }

    .environment-pill .status-dot {
      width: 6px;
      height: 6px;
      flex-basis: 6px;
    }

    .user-chip {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .avatar {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
      font-size: 11px;
      font-weight: 800;
    }

    .user-name {
      max-width: 120px;
      overflow: hidden;
      color: var(--text, #10233f);
      font-size: 10px;
      font-weight: 700;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .content {
      width: min(100%, 1250px);
      margin: 0 auto;
      padding: 34px 34px 25px;
    }

    .page-section h1,
    .generation-view h1 {
      margin: 7px 0 9px;
      color: var(--text, #10233f);
      font-size: clamp(25px, 3vw, 34px);
      line-height: 1.15;
      letter-spacing: -1px;
    }

    .page-section h1 span {
      color: var(--blue, #1649a6);
    }

    .eyebrow {
      color: var(--blue, #1649a6);
      font-size: 9px;
      font-weight: 850;
      letter-spacing: 1.35px;
    }

    .subheading {
      max-width: 650px;
      margin: 0;
      color: var(--muted, #60728a);
      font-size: 12px;
      line-height: 1.7;
    }

    .page-intro {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 25px;
    }

    .page-intro > .button {
      flex: 0 0 auto;
    }

    .button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 39px;
      padding: 0 15px;
      border: 1px solid transparent;
      border-radius: 8px;
      font: inherit;
      font-size: 10px;
      font-weight: 750;
      text-decoration: none;
      cursor: pointer;
      transition: background 0.18s, border-color 0.18s, transform 0.18s;
    }

    .button:hover {
      transform: translateY(-1px);
    }

    .button-primary {
      background: var(--blue, #1649a6);
      color: #fff;
    }

    .button-primary:hover {
      background: var(--blue-hover, #103b88);
    }

    .button-secondary {
      border-color: var(--border, #d9e3ef);
      background: var(--surface, #fff);
      color: var(--text, #10233f);
    }

    .button-secondary:hover {
      border-color: var(--blue, #1649a6);
      background: var(--surface-muted, #edf3fa);
    }

    .button-light {
      background: #fff;
      color: #1649a6;
    }

    .button-light:hover {
      background: #edf3ff;
    }

    .button-quiet {
      min-height: 33px;
      padding: 0 11px;
      border-color: var(--border, #d9e3ef);
      background: var(--surface, #fff);
      color: var(--blue, #1649a6);
    }

    .hero-card {
      position: relative;
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      gap: 25px;
      min-height: 260px;
      margin-bottom: 31px;
      padding: 30px 32px;
      overflow: hidden;
      border-radius: 15px;
      background: linear-gradient(120deg, #123b82, #1b58ad 58%, #3778c7);
      color: #fff;
      box-shadow: 0 15px 35px rgba(17, 55, 112, 0.14);
    }

    .hero-content {
      position: relative;
      z-index: 1;
      align-self: center;
    }

    .hero-kicker {
      color: #c7dcff;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.2px;
    }

    .hero-content h2 {
      max-width: 520px;
      margin: 15px 0 11px;
      font-size: clamp(20px, 2.5vw, 28px);
      line-height: 1.22;
      letter-spacing: -0.7px;
    }

    .hero-content h2 span {
      color: #c7dcff;
    }

    .hero-content p {
      max-width: 450px;
      margin: 0 0 19px;
      color: #e0ebff;
      font-size: 11px;
      line-height: 1.7;
    }

    .hero-visual {
      position: relative;
      display: grid;
      place-items: center;
      min-width: 0;
      padding: 10px 5px;
    }

    .visual-window {
      width: 100%;
      max-width: 390px;
      overflow: hidden;
      border: 1px solid #ffffff45;
      border-radius: 10px;
      background: #10294f;
      box-shadow: 0 15px 35px #071c3b55;
      transform: rotate(1deg);
    }

    .window-bar {
      display: flex;
      align-items: center;
      gap: 5px;
      height: 31px;
      padding: 0 11px;
      border-bottom: 1px solid #ffffff20;
      background: #17365f;
    }

    .window-bar i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #a9bdd9;
    }

    .window-bar span {
      margin-left: 8px;
      color: #c2d3eb;
      font-family: Consolas, monospace;
      font-size: 8px;
    }

    .visual-code {
      padding: 15px 13px 12px;
      color: #dce8fb;
      font-family: Consolas, monospace;
      font-size: 10px;
      line-height: 2;
    }

    .visual-code b {
      display: inline-block;
      width: 26px;
      color: #7189aa;
      font-weight: 400;
    }

    .code-purple {
      color: #c7a8ff;
    }

    .code-green {
      color: #9ee2bd;
    }

    .visual-footer {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 9px 13px;
      border-top: 1px solid #ffffff20;
      color: #b9d7c9;
      font-size: 8px;
    }

    .visual-footer .status-dot {
      width: 6px;
      height: 6px;
      flex-basis: 6px;
    }

    .floating-chip {
      position: absolute;
      z-index: 2;
      padding: 8px 10px;
      border: 1px solid #ffffff55;
      border-radius: 7px;
      background: #fff;
      color: #1649a6;
      box-shadow: 0 6px 18px #092b5a35;
      font-size: 8px;
      font-weight: 800;
    }

    .chip-top {
      top: 1px;
      right: 0;
    }

    .chip-bottom {
      bottom: 0;
      left: 0;
    }

    .section-title-row {
      display: flex;
      align-items: end;
      justify-content: space-between;
      margin: 27px 0 13px;
    }

    .section-title-row h2 {
      margin: 5px 0 0;
      color: var(--text, #10233f);
      font-size: 17px;
      letter-spacing: -0.35px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 13px;
    }

    .stat-card {
      position: relative;
      min-height: 125px;
      padding: 17px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 11px;
      background: var(--surface, #fff);
      box-shadow: 0 5px 18px rgba(8, 30, 65, 0.035);
    }

    .stat-icon {
      display: grid;
      place-items: center;
      width: 29px;
      height: 29px;
      margin-bottom: 12px;
      border-radius: 8px;
      font-size: 14px;
    }

    .icon-blue {
      background: #e8f0ff;
      color: #2458b0;
    }

    .icon-violet {
      background: #f0eaff;
      color: #7652c7;
    }

    .icon-green {
      background: #e5f7ee;
      color: #178653;
    }

    .stat-label {
      color: var(--muted, #60728a);
      font-size: 9px;
    }

    .stat-card > strong {
      display: block;
      margin-top: 5px;
      color: var(--text, #10233f);
      font-size: 23px;
    }

    .stat-card > small {
      display: block;
      margin-top: 3px;
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .stat-card .ready-text {
      color: #168653;
      font-size: 17px;
    }

    .recent-heading {
      margin-top: 32px;
    }

    .text-button {
      border: 0;
      background: transparent;
      color: var(--blue, #1649a6);
      font: inherit;
      font-size: 9px;
      font-weight: 750;
      cursor: pointer;
    }

    .folder-item {
      cursor: default;
    }

    .panel {
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 11px;
      background: var(--surface, #fff);
      box-shadow: 0 5px 20px rgba(8, 30, 65, 0.035);
    }

    .recent-panel {
      padding: 0 16px;
    }

    .project-row,
    .history-row {
      display: flex;
      align-items: center;
      gap: 13px;
      min-height: 73px;
      border-bottom: 1px solid var(--border, #e6edf5);
    }

    .project-row:last-child,
    .history-row:last-child {
      border-bottom: 0;
    }

    .project-symbol {
      display: grid;
      place-items: center;
      width: 35px;
      height: 35px;
      flex: 0 0 35px;
      border-radius: 9px;
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
      font-size: 16px;
    }

    .project-info {
      display: grid;
      min-width: 0;
      flex: 1;
      gap: 5px;
    }

    .project-info strong {
      overflow: hidden;
      color: var(--text, #10233f);
      font-size: 10px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .project-info span {
      overflow: hidden;
      color: var(--muted, #60728a);
      font-size: 8px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .project-info i {
      padding: 0 3px;
      font-style: normal;
    }

    .project-date,
    .history-date {
      color: var(--muted, #60728a);
      font-size: 8px;
      white-space: nowrap;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 35px 18px;
      text-align: center;
    }

    .empty-icon {
      display: grid;
      place-items: center;
      width: 43px;
      height: 43px;
      margin-bottom: 12px;
      border-radius: 12px;
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
      font-size: 19px;
    }

    .empty-state strong {
      color: var(--text, #10233f);
      font-size: 12px;
    }

    .empty-state p {
      max-width: 360px;
      margin: 7px 0 15px;
      color: var(--muted, #60728a);
      font-size: 9px;
      line-height: 1.6;
    }

    .how-heading {
      margin-top: 31px;
    }

    .steps-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 13px;
    }

    .step-card {
      position: relative;
      min-height: 145px;
      padding: 17px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 11px;
      background: var(--surface, #fff);
    }

    .step-number {
      position: absolute;
      top: 15px;
      right: 15px;
      color: #9babc0;
      font-size: 9px;
      font-weight: 800;
    }

    .step-icon {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      margin-bottom: 13px;
      border-radius: 9px;
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
      font-size: 15px;
    }

    .step-card h3 {
      margin: 0 0 6px;
      color: var(--text, #10233f);
      font-size: 11px;
    }

    .step-card p {
      margin: 0;
      color: var(--muted, #60728a);
      font-size: 9px;
      line-height: 1.6;
    }

    .narrow-section {
      width: min(100%, 820px);
      margin: 0 auto;
    }

    .narrow-section > .subheading {
      margin-bottom: 23px;
    }

    .wizard-progress {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 22px 0 17px;
      padding: 15px 17px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 10px;
      background: var(--surface, #fff);
    }

    .wizard-step {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }

    .wizard-step > span {
      display: grid;
      place-items: center;
      width: 27px;
      height: 27px;
      flex: 0 0 27px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 50%;
      color: var(--muted, #60728a);
      font-size: 10px;
      font-weight: 800;
    }

    .wizard-step.active > span,
    .wizard-step.done > span {
      border-color: var(--blue, #1649a6);
      background: var(--blue, #1649a6);
      color: #fff;
    }

    .wizard-step strong,
    .wizard-step small {
      display: block;
      white-space: nowrap;
    }

    .wizard-step strong {
      color: var(--text, #10233f);
      font-size: 9px;
    }

    .wizard-step small {
      margin-top: 3px;
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .wizard-line {
      height: 1px;
      min-width: 12px;
      flex: 1;
      background: var(--border, #d9e3ef);
    }

    .wizard-line.done {
      background: var(--blue, #1649a6);
    }

    .form-panel {
      padding: 25px;
    }

    .form-heading {
      margin-bottom: 22px;
    }

    .form-step-label {
      color: var(--blue, #1649a6);
      font-size: 8px;
      font-weight: 850;
      letter-spacing: 1.2px;
    }

    .form-heading h2 {
      margin: 7px 0 5px;
      color: var(--text, #10233f);
      font-size: 18px;
    }

    .form-heading p {
      margin: 0;
      color: var(--muted, #60728a);
      font-size: 10px;
      line-height: 1.6;
    }

    .form-panel label {
      display: block;
      margin: 16px 0 7px;
      color: var(--text, #10233f);
      font-size: 10px;
      font-weight: 750;
    }

    .field {
      display: block;
      width: 100%;
      padding: 11px 12px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 8px;
      outline: none;
      background: var(--surface, #fff);
      color: var(--text, #10233f);
      font: inherit;
      font-size: 10px;
      transition: border 0.2s, box-shadow 0.2s;
    }

    .field:focus {
      border-color: var(--blue, #1649a6);
      box-shadow: 0 0 0 3px #1649a615;
    }

    .textarea-field {
      min-height: 130px;
      resize: vertical;
      line-height: 1.6;
    }

    .field-meta {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      margin-top: 6px;
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .sample-area {
      margin-top: 20px;
    }

    .sample-area > strong {
      color: var(--text, #10233f);
      font-size: 9px;
    }

    .sample-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-top: 9px;
    }

    .sample-button {
      padding: 7px 10px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 7px;
      background: var(--surface, #fff);
      color: var(--blue, #1649a6);
      font: inherit;
      font-size: 8px;
      font-weight: 700;
      cursor: pointer;
    }

    .sample-button:hover {
      border-color: var(--blue, #1649a6);
      background: var(--blue-soft, #e8f0ff);
    }

    .form-error {
      margin: 14px 0 0;
      color: var(--danger, #b42332);
      font-size: 11px;
      font-weight: 600;
    }

    .form-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 25px;
      padding-top: 17px;
      border-top: 1px solid var(--border, #e6edf5);
    }

    .small {
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .choice-group {
      margin-top: 23px;
    }

    .palette-selector {
      margin: 24px 0 0;
      padding: 18px 0 0;
      border: 0;
      border-top: 1px solid var(--border, #e6edf5);
    }

    .palette-selector legend {
      padding: 0;
      color: var(--text, #10233f);
      font-size: 11px;
      font-weight: 800;
    }

    .palette-selector > p {
      margin: 5px 0 12px;
      color: var(--muted, #60728a);
      font-size: 8px;
      line-height: 1.5;
    }

    .palette-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(205px, 1fr));
      gap: 8px;
    }

    .palette-card {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      min-width: 0;
      padding: 10px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 9px;
      background: var(--surface, #fff);
      cursor: pointer;
    }

    .palette-card.selected {
      border-color: var(--blue, #1649a6);
      background: var(--blue-soft, #e8f0ff);
      box-shadow: 0 0 0 1px var(--blue, #1649a6) inset;
    }

    .palette-card input {
      flex: 0 0 auto;
      margin: 2px 0 0;
      accent-color: var(--blue, #1649a6);
    }

    .palette-card:focus-within {
      outline: 3px solid var(--accent, #655cf6);
      outline-offset: 2px;
    }

    .palette-card-content {
      display: grid;
      min-width: 0;
      gap: 4px;
    }

    .palette-card-content > strong {
      color: var(--text, #10233f);
      font-size: 9px;
    }

    .palette-card-content > small,
    .palette-prompt-note {
      color: var(--muted, #60728a);
      font-size: 8px;
      line-height: 1.45;
    }

    .palette-swatches {
      display: flex;
      gap: 5px;
      margin-top: 3px;
    }

    .palette-swatch {
      width: 25px;
      height: 16px;
      border: 1px solid rgba(16, 35, 63, 0.18);
      border-radius: 4px;
    }

    .custom-palette-fields {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 12px;
      padding: 11px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 9px;
      background: var(--surface-muted, #f5f8fc);
    }

    .custom-palette-fields label {
      display: flex;
      align-items: center;
      gap: 7px;
      margin: 0;
      color: var(--text, #10233f);
      font-size: 8px;
    }

    .custom-palette-fields input[type="color"] {
      width: 34px;
      height: 28px;
      padding: 2px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 5px;
      background: var(--surface, #fff);
      cursor: pointer;
    }

    .custom-palette-fields code {
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .palette-sample {
      max-width: 260px;
      overflow: hidden;
      margin-top: 12px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 8px;
    }

    .palette-sample-header {
      height: 10px;
    }

    .palette-sample-body {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 45px;
      padding: 8px;
    }

    .palette-sample-line {
      width: 58%;
      height: 6px;
      border-radius: 4px;
      background: rgba(16, 35, 63, 0.28);
    }

    .palette-sample-action {
      width: 27%;
      height: 18px;
      border-radius: 5px;
    }

    .palette-prompt-preview,
    .palette-review-prompt {
      color: var(--muted, #60728a);
      font-size: 8px;
      line-height: 1.5;
    }

    .palette-review-name {
      display: block;
      margin-bottom: 7px;
      color: var(--text, #10233f);
      font-size: 10px;
    }

    .palette-review-swatches {
      margin-top: 0;
    }

    .choice-group-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 10px;
    }

    .choice-group-heading h3 {
      margin: 0;
      color: var(--text, #10233f);
      font-size: 11px;
    }

    .choice-group-heading p {
      margin: 4px 0 0;
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .selected-count {
      color: #168653;
      font-size: 8px;
      font-weight: 750;
    }

    .choice-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 9px;
    }

    .choice-card {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      min-height: 65px;
      padding: 10px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 9px;
      background: var(--surface, #fff);
      text-align: left;
      cursor: pointer;
      transition: 0.18s;
    }

    .choice-card:hover {
      border-color: #8aa9d9;
    }

    .choice-card:focus-visible,
    .file-item:focus-visible {
      outline: 3px solid var(--accent, #655cf6);
      outline-offset: 2px;
    }

    .choice-card.selected {
      border-color: var(--blue, #1649a6);
      background: var(--blue-soft, #e8f0ff);
      box-shadow: 0 0 0 1px var(--blue, #1649a6) inset;
    }

    .choice-icon {
      display: grid;
      place-items: center;
      width: 29px;
      height: 29px;
      flex: 0 0 29px;
      border-radius: 8px;
      background: var(--page, #f5f8fc);
      color: var(--blue, #1649a6);
      font-size: 11px;
      font-weight: 800;
    }

    .choice-copy {
      display: grid;
      min-width: 0;
      flex: 1;
      gap: 4px;
    }

    .choice-copy strong {
      overflow: hidden;
      color: var(--text, #10233f);
      font-size: 9px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .choice-copy small {
      overflow: hidden;
      color: var(--muted, #60728a);
      font-size: 7px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .choice-radio {
      display: grid;
      place-items: center;
      width: 17px;
      height: 17px;
      flex: 0 0 17px;
      border: 1px solid var(--border, #cbd7e5);
      border-radius: 50%;
      color: #fff;
      font-size: 9px;
    }

    .choice-card.selected .choice-radio {
      border-color: var(--blue, #1649a6);
      background: var(--blue, #1649a6);
    }

    .review-block {
      padding: 14px 0;
      border-bottom: 1px solid var(--border, #e6edf5);
    }

    .review-label {
      margin-bottom: 8px;
      color: var(--muted, #60728a);
      font-size: 8px;
      font-weight: 850;
      letter-spacing: 1px;
    }

    .review-name {
      color: var(--text, #10233f);
      font-size: 14px;
    }

    .review-prompt {
      margin: 0;
      color: var(--muted, #60728a);
      font-size: 10px;
      line-height: 1.7;
      white-space: pre-wrap;
    }

    .stack-summary {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 9px;
    }

    .stack-summary > div {
      padding: 11px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 8px;
      background: var(--page, #f5f8fc);
    }

    .summary-tech {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }

    .summary-tech-logo {
      display: grid;
      width: 23px;
      height: 23px;
      flex: 0 0 23px;
      place-items: center;
      font-size: 9px;
      font-weight: 850;
    }

    .stack-summary small {
      display: block;
    }

    .stack-summary .summary-tech strong {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .stack-summary small {
      margin-bottom: 5px;
      color: var(--muted, #60728a);
      font-size: 7px;
      font-weight: 800;
      letter-spacing: 0.8px;
    }

    .stack-summary strong {
      color: var(--text, #10233f);
      font-size: 10px;
    }

    .history-panel {
      padding: 0 18px;
    }

    .history-toolbar {
      padding: 18px 0 12px;
      border-bottom: 1px solid var(--border, #e6edf5);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
    }

    .history-toolbar h2 {
      margin: 0;
      font-size: 13px;
    }

    .history-toolbar p {
      margin: 4px 0 0;
      color: var(--muted, #60728a);
      font-size: 9px;
    }

    .history-search {
      width: min(100%, 310px);
      min-height: 36px;
      padding: 8px 11px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 8px;
      background: var(--surface, #fff);
      color: var(--text, #10233f);
      font: inherit;
      font-size: 10px;
    }

    .history-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .history-actions .button {
      margin: 0;
      padding: 8px 10px;
      font-size: 9px;
    }

    .button-danger {
      border: 1px solid #f0caca;
      border-radius: 8px;
      background: #fff7f7;
      color: #b42318;
      cursor: pointer;
    }

    .history-row {
      min-height: 76px;
    }

    .history-row .button {
      margin-left: 8px;
    }

    .architecture-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      margin-bottom: 20px;
    }

    .architecture-summary {
      display: grid;
      gap: 17px;
      padding: 18px;
      margin-bottom: 14px;
    }

    .architecture-summary > div:first-child > span {
      color: var(--muted, #60728a);
      font-size: 8px;
      font-weight: 850;
      letter-spacing: 1px;
    }

    .architecture-summary > div:first-child > p {
      margin: 7px 0 0;
      color: var(--text, #10233f);
      font-size: 10px;
      line-height: 1.65;
    }

    .architecture-layout {
      display: grid;
      grid-template-columns: minmax(240px, 0.78fr) minmax(0, 1.6fr);
      gap: 14px;
    }

    .file-panel,
    .code-panel {
      min-width: 0;
      overflow: hidden;
    }

    .panel-heading {
      padding: 15px 16px;
      border-bottom: 1px solid var(--border, #e6edf5);
    }

    .panel-heading h2 {
      margin: 0;
      font-size: 11px;
    }

    .panel-heading p {
      margin: 4px 0 0;
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .file-tree {
      max-height: 460px;
      overflow: auto;
      padding: 8px;
    }

    .file-item {
      display: flex;
      align-items: center;
      gap: 7px;
      width: 100%;
      min-width: 0;
      min-height: 30px;
      padding-top: 5px;
      padding-bottom: 5px;
      border: 0;
      border-radius: 5px;
      background: transparent;
      color: var(--muted, #60728a);
      text-align: left;
      font: inherit;
      font-size: 11px;
      cursor: pointer;
    }

    .file-item:hover,
    .file-selected {
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
      font-weight: 700;
    }

    .code-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 13px 15px;
      border-bottom: 1px solid var(--border, #e6edf5);
    }

    .code-toolbar > div {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }

    .code-toolbar strong {
      overflow: hidden;
      font-size: 11px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .file-indicator {
      color: #22a66b;
      font-size: 9px;
    }

    .preview-label {
      padding: 4px 8px;
      border-radius: 4px;
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
      font-size: 9px;
      font-weight: 850;
      letter-spacing: 0.5px;
      white-space: nowrap;
    }

    .code-preview {
      --code-background: #0f172a;
      --code-foreground: #e2e8f0;
      --code-comment: #9aa9bf;
      --code-string: #8cdeb4;
      --code-keyword: #d0b4ff;
      --code-number: #ffc18a;
      min-height: 300px;
      max-height: 460px;
      margin: 0;
      padding: 17px;
      overflow: auto;
      background: var(--code-background);
      color: var(--code-foreground);
      font-family: Consolas, monospace;
      font-size: 12px;
      line-height: 1.7;
      white-space: pre-wrap;
    }

    .architecture-flow-panel {
      margin-top: 14px;
      padding-bottom: 16px;
    }

    .architecture-flow {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 22px 15px 8px;
    }

    .flow-node {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      min-width: 0;
      padding: 16px 10px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 9px;
      background: var(--page, #f5f8fc);
      text-align: center;
    }

    .flow-icon {
      color: var(--blue, #1649a6);
      font-size: 19px;
    }

    .flow-node small {
      color: var(--muted, #60728a);
      font-size: 9px;
      letter-spacing: 0.8px;
    }

    .flow-node strong {
      color: var(--text, #10233f);
      font-size: 12px;
    }

    .flow-node p {
      margin: 0;
      color: var(--muted, #60728a);
      font-size: 10px;
    }

    .flow-arrow {
      color: var(--blue, #1649a6);
      font-size: 15px;
    }

    .bottom-actions {
      display: flex;
      gap: 9px;
      margin-top: 17px;
    }

    .generation-view {
      width: min(100%, 640px);
      margin: 42px auto 72px;
      text-align: center;
    }

    .generation-orb {
      display: grid;
      place-items: center;
      width: 60px;
      height: 60px;
      margin: 0 auto 18px;
      border: 1px solid #b9cafa;
      border-radius: 18px;
      background: linear-gradient(135deg, #e8f0ff, #f2ecff);
      color: var(--blue, #1649a6);
      font-size: 28px;
    }

    .generation-view .subheading {
      margin: 0 auto;
      max-width: 520px;
    }

    .generation-stack {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 9px;
      margin: 18px auto 0;
      color: var(--muted, #60728a);
    }

    .generation-tech {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .generation-tech .tech-logo {
      display: grid;
      width: 21px;
      height: 21px;
      flex: 0 0 21px;
      place-items: center;
      padding: 0;
      font-size: 9px;
    }

    .generation-stack > span:nth-child(odd) {
      padding: 6px 11px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 999px;
      background: var(--surface, #fff);
      color: var(--text, #10233f);
      font-weight: 600;
    }

    .generation-panel {
      margin-top: 24px;
      padding: 23px;
      text-align: left;
    }

    .generation-status {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .generation-status strong {
      display: block;
      color: var(--text, #10233f);
      font-size: 13px;
    }

    .generation-status small {
      display: block;
      margin-top: 5px;
      color: var(--muted, #60728a);
      font-size: 10px;
    }

    .generation-status-dot {
      width: 10px;
      height: 10px;
      flex: 0 0 auto;
      border-radius: 50%;
      background: #3478e5;
      box-shadow: 0 0 0 5px #3478e51a;
      animation: generation-pulse 1.8s ease-in-out infinite;
    }

    @keyframes generation-pulse {
      50% { box-shadow: 0 0 0 9px #3478e508; }
    }

    .progress-track {
      height: 7px;
      margin: 17px 0 20px;
      overflow: hidden;
      border-radius: 10px;
      background: var(--surface-muted, #edf3fa);
    }

    .progress-fill {
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, #1649a6, #5d91e6);
      transition: width 0.3s ease;
    }

    .progress-fill.indeterminate {
      width: 40% !important;
      animation: generation-progress 1.4s ease-in-out infinite alternate;
    }

    @keyframes generation-progress {
      from { transform: translateX(-10%); }
      to { transform: translateX(160%); }
    }

    .generation-transport-note,
    .preview-unavailable {
      margin: 16px 0;
      color: var(--muted, #60728a);
      font-size: 12px;
      line-height: 1.6;
    }

    .generation-cancel {
      min-height: 36px;
    }

    .preview-unavailable {
      padding: 48px 24px;
      text-align: center;
    }

    @media (prefers-reduced-motion: reduce) {
      .progress-fill.indeterminate,
      .generation-status-dot {
        animation: none;
      }
    }

    .demo-note {
      margin-top: 14px;
      color: var(--muted, #60728a);
      font-size: 11px;
      line-height: 1.6;
    }

    .workspace-footer {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      margin-top: 42px;
      padding-top: 14px;
      border-top: 1px solid var(--border, #d9e3ef);
      color: var(--muted, #60728a);
      font-size: 10px;
    }

    .workspace-footer i {
      padding: 0 4px;
      font-style: normal;
    }

    .assistant-button {
      position: fixed;
      right: 26px;
      bottom: 25px;
      z-index: 20;
      display: grid;
      place-items: center;
      width: 54px;
      height: 54px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: linear-gradient(135deg, #7569ff, #438eff);
      color: #fff;
      box-shadow: 0 7px 30px rgba(93, 102, 255, 0.42);
      font: inherit;
      font-size: 25px;
      cursor: pointer;
      transition: transform 0.2s ease;
    }

    .assistant-button:hover {
      transform: scale(1.08);
    }

    .assistant-panel {
      position: fixed;
      right: 26px;
      bottom: 92px;
      z-index: 21;
      display: flex;
      flex-direction: column;
      width: min(320px, calc(100vw - 34px));
      max-height: min(470px, calc(100vh - 120px));
      overflow: hidden;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 13px;
      background: var(--surface, #fff);
      color: var(--text, #10233f);
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
    }

    .assistant-header {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 14px 16px;
      border-bottom: 1px solid var(--border, #d9e3ef);
      background: var(--surface-secondary, #edf3fa);
    }

    .assistant-avatar {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      flex: 0 0 34px;
      border-radius: 10px;
      background: linear-gradient(135deg, #7569ff, #438eff);
      color: #fff;
    }

    .assistant-heading {
      min-width: 0;
      flex: 1;
    }

    .assistant-heading strong,
    .assistant-heading small {
      display: block;
    }

    .assistant-heading strong {
      color: var(--text, #10233f);
      font-size: 12px;
    }

    .assistant-heading small {
      margin-top: 5px;
      color: var(--muted, #60728a);
      font-size: 9px;
    }

    .live-dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      margin-right: 4px;
      border-radius: 50%;
      background: #54dbad;
      vertical-align: 1px;
    }

    .assistant-close {
      margin-left: auto;
      border: 0;
      background: transparent;
      color: var(--muted, #60728a);
      font-size: 20px;
      cursor: pointer;
    }

    .assistant-body {
      padding: 15px 16px;
      overflow-y: auto;
    }

    .assistant-message {
      margin: 0 0 12px;
      padding: 12px 13px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 9px;
      background: var(--surface-secondary, #edf3fa);
      color: var(--text, #10233f);
      font-size: 11px;
      line-height: 1.7;
      overflow-wrap: anywhere;
    }

    .assistant-message.user-message {
      margin-left: 28px;
      border-color: #d9d4ff;
      background: #f0eeff;
    }

    .assistant-message.assistant-reply {
      margin-right: 18px;
      border-left: 3px solid #7569ff;
    }

    .typing-indicator {
      color: var(--muted, #60728a);
      font-style: italic;
    }

    .assistant-form {
      display: flex;
      gap: 8px;
      padding: 0 16px 12px;
    }

    .assistant-form input {
      min-width: 0;
      flex: 1;
      padding: 10px 12px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 8px;
      outline: none;
      background: var(--page, #f5f8fc);
      color: var(--text, #10233f);
      font: inherit;
      font-size: 11px;
    }

    .assistant-form input:focus {
      border-color: #7569ff;
      box-shadow: 0 0 0 3px rgba(117, 105, 255, 0.12);
    }

    .assistant-form button {
      display: grid;
      place-items: center;
      width: 36px;
      flex: 0 0 36px;
      border: 0;
      border-radius: 8px;
      background: #655cf6;
      color: #fff;
      cursor: pointer;
    }

    .assistant-disclaimer {
      margin: 0;
      padding: 0 16px 12px;
      color: var(--muted, #60728a);
      font-size: 8px;
    }

    .sample-ui-panel {
      margin-top: 16px;
      padding: 20px;
    }
    .sample-ui-heading {
      margin-bottom: 15px;
    }
    .sample-ui-heading h2 {
      margin: 0 0 5px;
      color: var(--text, #10233f);
      font-size: 17px;
    }
    .sample-ui-heading p {
      margin: 0;
      color: var(--muted, #60728a);
      font-size: 12px;
    }
    .sample-app-preview {
      display: grid;
      grid-template-columns: 190px minmax(0, 1fr);
      min-height: 270px;
      overflow: hidden;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 11px;
      background: #fff;
    }
    .sample-app-sidebar {
      padding: 16px 12px;
      border-right: 1px solid #e5ebf3;
      background: #f8faff;
    }
    .sample-app-brand {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      margin-bottom: 22px;
      color: #142746;
      font-size: 11px;
    }
    .sample-brand-mark, .sample-user-avatar {
      display: grid;
      place-items: center;
      width: 27px;
      height: 27px;
      flex: 0 0 27px;
      border-radius: 8px;
      background: #2454b4;
      color: white;
      font-weight: 800;
    }
    .sample-app-nav {
      margin: 5px 0;
      padding: 10px 9px;
      border-radius: 7px;
      color: #61718a;
      font-size: 11px;
    }
    .sample-app-nav.active {
      background: #e8f0ff;
      color: #1649a6;
      font-weight: 750;
    }
    .sample-app-main {
      min-width: 0;
      padding: 18px;
    }
    .sample-app-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 17px;
    }
    .sample-app-stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 9px;
      margin-bottom: 15px;
    }
    .sample-app-stats > div {
      padding: 12px;
      border: 1px solid #e5ebf3;
      border-radius: 8px;
      background: #fff;
    }
    .code-preview .code-comment { color: var(--code-comment); }
    .code-preview .code-string { color: var(--code-string); }
    .code-preview .code-keyword { color: var(--code-keyword); font-weight: 650; }
    .code-preview .code-number { color: var(--code-number); }
    :host-context(.light-theme) .code-preview {
      --code-background: #f3f6fb;
      --code-foreground: #17243a;
      --code-comment: #52657d;
      --code-string: #17613c;
      --code-keyword: #6032a5;
      --code-number: #8a3d08;
      border: 1px solid var(--border, #d9e3ef);
    }

    .nav-caption, .breadcrumb, .eyebrow, .environment-pill,
    .field-meta, .form-step-label, .selected-count, .choice-group-heading p,
    .review-label, .stack-summary small, .history-date {
      font-size: 10px;
    }
    .nav-link { font-size: 14px; }
    .topbar-title { font-size: 17px; }
    .user-name, .engine-card strong { font-size: 12px; }
    .engine-card small, .sidebar-home { font-size: 11px; }
    .subheading { font-size: 14px; }
    .button { font-size: 12px; min-height: 41px; }
    .stat-label, .form-panel label, .form-heading p,
    .choice-copy strong, .review-name, .stack-summary strong,
    .history-row .project-info strong { font-size: 12px; }
    .field { font-size: 13px; }
    .small, .sample-button, .history-row .project-info span { font-size: 10px; }
    .choice-group-heading h3 { font-size: 13px; }
    .choice-icon {
      width: 38px;
      height: 38px;
      flex-basis: 38px;
      font-size: 16px;
      font-weight: 850;
    }
    .tech-logo {
      border-radius: 10px;
      background: #eef3ff;
      color: #2454a6;
      box-shadow: inset 0 0 0 1px #dce7fb;
    }
    .tech-logo[data-tech="Angular"] { background: #fff0f1; color: #dd0031; }
    .tech-logo[data-tech="React"] { background: #e8f8ff; color: #087ea4; }
    .tech-logo[data-tech="Vue.js"] { background: #e8f8ef; color: #287b54; }
    .tech-logo[data-tech="Spring Boot"] { background: #edf8e9; color: #4c8c32; }
    .tech-logo[data-tech="Node.js"] { background: #eef8e8; color: #43852c; }
    .tech-logo[data-tech="Django"] { background: #eaf4ee; color: #174b36; }
    .tech-logo[data-tech="MySQL"] { background: #eaf5ff; color: #00758f; }
    .tech-logo[data-tech="H2 Database"] { background: #f1edff; color: #6941a5; }
    .tech-logo[data-tech="MongoDB"] { background: #edf8e9; color: #287b45; }

    @media (max-width: 800px) {
      .workspace-shell { display: block; }
      .sidebar { position: relative; width: auto; height: auto; border-right: 0; border-bottom: 1px solid var(--border, #d9e3ef); }
      .nav-caption, .sidebar-bottom { display: none; }
      .nav-list { display: flex; gap: 5px; overflow-x: auto; }
      .hero-card, .architecture-layout { grid-template-columns: 1fr; }
    }
  `],
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthApiService);
  private readonly projectService = inject(ProjectService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly feedback = inject(UiFeedbackService);

  activePage: WorkspacePage = 'dashboard';
  generating = false;
  generationStatus = 'Ready to generate';
  generationPhase: 'idle' | 'generating' | 'preparing' | 'completed' | 'failed' | 'timeout' | 'cancelled' = 'idle';
  generationElapsedSeconds = 0;
  createStep = 1;
  formError = '';
  codeCopied = false;

  projectName = '';
  prompt = '';
  stack: ProjectStack = { front: 'Angular', back: 'Spring Boot', db: 'MySQL' };
  paletteChoice: PaletteChoice = 'prompt';
  customPalette = {
    primary: '#0F766E',
    secondary: '#CCFBF1',
    accent: '#F97316',
  };
  readonly paletteSwatchNames = ['Primary', 'Secondary', 'Accent'] as const;
  readonly paletteOptions: PaletteOption[] = [
    {
      choice: 'prompt',
      label: 'Use colors from my prompt',
      description: 'Let your requirements guide the website colors.',
    },
    {
      choice: 'default',
      label: 'Use default palette',
      description: 'Balanced blue, pale blue, and amber.',
      requestName: 'Default',
      colors: ['#1649A6', '#E8F0FF', '#F2A900'],
    },
    {
      choice: 'ocean',
      label: 'Ocean',
      description: 'Deep blue, clear cyan, and warm amber.',
      requestName: 'Ocean',
      colors: ['#075985', '#CFFAFE', '#F59E0B'],
    },
    {
      choice: 'forest',
      label: 'Forest',
      description: 'Evergreen, fresh green, and earthy gold.',
      requestName: 'Forest',
      colors: ['#166534', '#DCFCE7', '#D97706'],
    },
    {
      choice: 'sunset',
      label: 'Sunset',
      description: 'Berry, blush, and bright orange.',
      requestName: 'Sunset',
      colors: ['#9F1239', '#FFE4E6', '#F97316'],
    },
    {
      choice: 'monochrome',
      label: 'Monochrome',
      description: 'Ink, light gray, and slate.',
      requestName: 'Monochrome',
      colors: ['#111827', '#E5E7EB', '#6B7280'],
    },
    {
      choice: 'custom',
      label: 'Custom',
      description: 'Choose primary, secondary, and accent colors.',
      colors: ['#0F766E', '#CCFBF1', '#F97316'],
    },
  ];

  readonly choiceGroups: StackChoiceGroup[] = [
    {
      key: 'front',
      title: 'Frontend framework',
      subtitle: 'Build the user interface',
      options: [
        { name: 'Angular', description: 'TypeScript framework' },
        { name: 'React', description: 'Component-based UI' },
        { name: 'Vue.js', description: 'Progressive framework' },
      ],
    },
    {
      key: 'back',
      title: 'Backend framework',
      subtitle: 'Power your application logic',
      options: [
        { name: 'Spring Boot', description: 'Java application framework' },
        { name: 'Node.js', description: 'JavaScript runtime' },
        { name: 'Django', description: 'Python web framework' },
      ],
    },
    {
      key: 'db',
      title: 'Database',
      subtitle: 'Choose where your data lives',
      options: [
        { name: 'MySQL', description: 'Relational database' },
        { name: 'H2 Database', description: 'Lightweight in-memory DB' },
        { name: 'MongoDB', description: 'Document-oriented NoSQL' },
      ],
    },
  ];

  projects: Project[] = [];
  currentProject: Project | null = null;
  parsedPlan: ParsedAiPlan | null = null;
  dynamicFiles: ProjectFile[] = [];
  selectedFilePath = '';
  safePreviewHtml: SafeHtml = '';
  zipDownloading = false;
  zipDownloadError = '';

  projectSearch = '';
  editingProjectId: number | null = null;

  chatOpen = false;
  chatMessage = '';
  chatWaiting = false;
  chatMessages: ChatMessage[] = [];
  private chatMessageId = 0;
  private chatTimer?: ReturnType<typeof setTimeout>;
  private generationSubscription?: Subscription;
  private generationTimer?: ReturnType<typeof setInterval>;
  private generationIdempotencyKey: string | null = null;
  private generationRequestFingerprint: string | null = null;

  ngOnInit(): void {
    this.projectService.getProjects().subscribe({
      next: (remoteList: GeneratedProject[]) => {
        const mapped = this.uniqueProjects(
          (Array.isArray(remoteList) ? remoteList : []).map((item) => this.mapProject(item)),
        );
        this.projects = mapped;
        this.currentProject = mapped[0] ?? null;
        if (this.currentProject) {
          this.hydrateProjectPlan(this.currentProject);
        } else {
          this.parsedPlan = null;
          this.dynamicFiles = [];
          this.selectedFilePath = '';
          this.safePreviewHtml = '';
        }
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('p2w-projects');
        }
      },
      error: () => {
        this.projects = [];
        this.currentProject = null;
        this.feedback.notify(
          'Could not load your project history from the server. Please try again.',
          'error',
        );
      },
    });
  }

  get pageTitle(): string {
    const titles: Record<WorkspacePage, string> = {
      dashboard: 'Overview',
      create: 'Create project',
      history: 'Project history',
      architecture: 'Architecture',
    };
    return titles[this.activePage];
  }

  get userInitials(): string {
    return displayUserInitial(this.auth.currentUserProfile());
  }

  get userName(): string {
    return displayUserName(this.auth.currentUserProfile());
  }

  get technologyCount(): number {
    return this.choiceGroups.reduce((total, group) => total + group.options.length, 0);
  }

  get selectedPaletteLabel(): string {
    return this.paletteOptions.find((option) => option.choice === this.paletteChoice)?.label
      ?? 'Use colors from my prompt';
  }

  get databaseSchemaPreview(): string {
    const schema = this.parsedPlan?.databaseSchema || this.parsedPlan?.databaseSchemaSql;
    if (schema === undefined || schema === null) return '';
    try {
      return databaseSchemaText(schema, 'database/schema');
    } catch {
      return '';
    }
  }

  get palettePreviewColors(): readonly [string, string, string] | null {
    if (this.paletteChoice === 'custom') {
      return [
        this.customPalette.primary,
        this.customPalette.secondary,
        this.customPalette.accent,
      ];
    }
    return this.paletteOptions.find((option) => option.choice === this.paletteChoice)?.colors ?? null;
  }

  paletteSwatches(choice: PaletteChoice): readonly string[] {
    if (choice === 'custom') {
      return [
        this.customPalette.primary,
        this.customPalette.secondary,
        this.customPalette.accent,
      ];
    }
    return this.paletteOptions.find((option) => option.choice === choice)?.colors ?? [];
  }

  get recentProjects(): Project[] {
    return this.projects.slice(0, 3);
  }

  get filteredProjects(): Project[] {
    const query = this.projectSearch.trim().toLowerCase();
    if (!query) return this.projects;
    return this.projects.filter((project) =>
      [project.name, project.prompt, project.stack.front, project.stack.back, project.stack.db]
        .some((value) => value.toLowerCase().includes(query))
    );
  }

  get selectedFileContent(): string {
    const found = this.dynamicFiles.find((f) => f.path === this.selectedFilePath);
    if (found?.content) {
      return found.content;
    }
    if (!this.currentProject) {
      return 'Create a project to see its generated source files.';
    }
    return 'No generated source file is available for this project.';
  }

  get highlightedCode(): SafeHtml {
    const tokens = /\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:abstract|async|await|boolean|break|case|catch|class|const|continue|def|else|enum|export|extends|false|final|finally|for|from|function|if|implements|import|interface|let|new|null|private|public|return|static|this|throw|true|try|var|void|while|SELECT|FROM|WHERE|CREATE|TABLE|INSERT|INTO|VALUES|UPDATE|DELETE|PRIMARY|KEY|NOT|NULL|INT|VARCHAR|BIGINT)\b|\b\d+(?:\.\d+)?\b/g;
    let output = '';
    let lastIndex = 0;
    const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    for (const match of this.selectedFileContent.matchAll(tokens)) {
      const index = match.index ?? 0;
      output += escape(this.selectedFileContent.slice(lastIndex, index));
      const token = match[0];
      const kind = token.startsWith('//') || token.startsWith('#')
        ? 'comment'
        : /^['"`]/.test(token)
          ? 'string'
          : /^\d/.test(token)
            ? 'number'
            : 'keyword';
      output += `<span class="code-${kind}">${escape(token)}</span>`;
      lastIndex = index + token.length;
    }
    output += escape(this.selectedFileContent.slice(lastIndex));
    return this.sanitizer.bypassSecurityTrustHtml(output);
  }

  get generatedFileCount(): number {
    return this.dynamicFiles.filter((file) => !file.folder).length;
  }

  ngOnDestroy(): void {
    this.generationSubscription?.unsubscribe();
    if (this.generationTimer) {
      clearInterval(this.generationTimer);
    }
    if (this.chatTimer) {
      clearTimeout(this.chatTimer);
    }
  }

  navigate(page: WorkspacePage): void {
    if (page === 'architecture' && !this.currentProject) return;
    this.activePage = page;
  }

  startNewProject(): void {
    this.editingProjectId = null;
    this.projectName = '';
    this.prompt = '';
    this.paletteChoice = 'prompt';
    this.formError = '';
    this.createStep = 1;
    this.activePage = 'create';
  }

  setStack(group: StackGroup, value: string): void {
    this.stack = { ...this.stack, [group]: value };
  }

  useSample(name: string, samplePrompt: string): void {
    this.projectName = name;
    this.prompt = samplePrompt;
    this.formError = '';
  }

  goToStep(step: number): void {
    this.formError = '';
    if (step >= 2 && !this.projectName.trim()) {
      this.formError = 'Please enter a project name before continuing.';
      this.createStep = 1;
      return;
    }
    if (step >= 2 && !this.prompt.trim()) {
      this.formError = 'Please describe your project requirements before continuing.';
      this.createStep = 1;
      return;
    }
    this.createStep = Math.min(3, Math.max(1, step));
  }

  // REAL AI GENERATION CONNECTED TO SPRING BOOT API
  generate(): void {
    if (this.generating) return;
    if (!this.projectName.trim() || !this.prompt.trim()) {
      this.formError = 'Enter a project name and project requirements first.';
      this.createStep = 1;
      return;
    }

    const colorPalette = this.colorPaletteRequest();
    if (colorPalette === null) {
      this.formError = 'Enter valid primary, secondary, and accent colors in #RRGGBB format.';
      this.activePage = 'create';
      this.createStep = 2;
      return;
    }

    this.generating = true;
    this.formError = '';
    this.generationPhase = 'generating';
    this.generationStatus = 'Waiting for the backend response';
    this.generationElapsedSeconds = 0;
    this.activePage = 'dashboard';
    this.generationTimer = setInterval(() => {
      this.generationElapsedSeconds += 1;
    }, 1000);

    const payload = {
      title: this.projectName.trim(),
      prompt: this.prompt.trim(),
      frontend: this.stack.front,
      backend: this.stack.back,
      database: this.stack.db,
      ...(colorPalette ? { colorPalette } : {}),
    };

    const requestFingerprint = JSON.stringify(payload);
    if (this.generationRequestFingerprint !== requestFingerprint || !this.generationIdempotencyKey) {
      this.generationIdempotencyKey = globalThis.crypto.randomUUID();
      this.generationRequestFingerprint = requestFingerprint;
    }
    this.generationStatus = 'Waiting for the backend response';
    this.generationSubscription = this.projectService.generateProject(
      payload,
      this.generationIdempotencyKey,
    ).pipe(
      map((response) => ({ response, plan: this.readGeneratedPlan(response) })),
      finalize(() => {
        this.generating = false;
        this.generationSubscription = undefined;
        if (this.generationTimer) {
          clearInterval(this.generationTimer);
          this.generationTimer = undefined;
        }
      }),
    ).subscribe({
      next: ({ response, plan }) => {
        this.generationPhase = 'preparing';
        this.generationStatus = 'Preparing preview';

        const created: Project = {
          id: response.id,
          name: response.title || this.projectName.trim(),
          prompt: response.prompt || this.prompt.trim(),
          stack: {
            front: response.frontend || this.stack.front,
            back: response.backend || this.stack.back,
            db: response.database || this.stack.db,
          },
          date: response.createdAt ? new Date(response.createdAt).toLocaleString() : new Date().toLocaleString(),
          generatedPlan: JSON.stringify(plan),
        };

        this.currentProject = created;
        this.hydrateProjectPlan(created);

        this.projects = this.uniqueProjects([
          created,
          ...this.projects.filter((project) => project.id !== created.id),
        ]);
        this.editingProjectId = null;
        this.generationPhase = 'completed';
        this.generationStatus = 'Project ready';
        this.generationIdempotencyKey = null;
        this.generationRequestFingerprint = null;
        this.activePage = 'architecture';
        this.feedback.notify(`“${created.name}” was generated and saved.`, 'success');
      },
      error: (err) => {
        this.failGeneration(err);
      },
    });
  }

  private colorPaletteRequest(): ProjectColorPalette | undefined | null {
    if (this.paletteChoice === 'prompt') {
      return undefined;
    }

    if (this.paletteChoice === 'custom') {
      const colors = [
        this.customPalette.primary,
        this.customPalette.secondary,
        this.customPalette.accent,
      ];
      if (colors.some((color) => !/^#[0-9a-fA-F]{6}$/.test(color))) {
        return null;
      }
      return {
        name: 'Custom',
        primary: this.customPalette.primary,
        secondary: this.customPalette.secondary,
        accent: this.customPalette.accent,
      };
    }

    const option = this.paletteOptions.find((item) => item.choice === this.paletteChoice);
    return option?.requestName ? { name: option.requestName } : undefined;
  }

  private readGeneratedPlan(response: GeneratedProject): ParsedAiPlan {
    if (!response.id || !response.generatedPlan) {
      throw new Error('The backend did not return a saved project and generated files.');
    }

    let plan: unknown;
    try {
      plan = JSON.parse(response.generatedPlan);
    } catch {
      throw new Error('The backend returned malformed project data. Please retry generation.');
    }

    if (!plan || typeof plan !== 'object') {
      throw new Error('The backend returned malformed project data. Please retry generation.');
    }

    const parsedPlan = plan as Partial<ParsedAiPlan>;
    const files = parsedPlan.files;
    if (!Array.isArray(files) || files.length === 0
        || files.some((file) => !file || typeof file.path !== 'string'
          || !file.path.trim() || typeof file.content !== 'string' || !file.content.trim())
        || typeof parsedPlan.previewHtml !== 'string' || !parsedPlan.previewHtml.trim()) {
      throw new Error('The AI response did not include usable source files and a project preview. Please retry.');
    }

    return parsedPlan;
  }

  private failGeneration(error: unknown): void {
    this.generating = false;
    this.generationPhase = error instanceof TimeoutError ? 'timeout' : 'failed';
    this.generationStatus = error instanceof TimeoutError ? 'Request timed out' : 'Generation failed';
    this.activePage = 'create';
    this.createStep = 3;
    this.formError = error instanceof TimeoutError
      ? 'The request timed out. The backend may still be processing it; retry this unchanged request safely.'
      : error instanceof HttpErrorResponse
      ? apiErrorMessage(
        error,
        'Project generation failed. Please review the backend and provider configuration.',
      )
      : error instanceof Error
        ? error.message
        : 'Project generation failed. Please review the backend and provider configuration.';
  }

  cancelGeneration(): void {
    if (!this.generating) return;
    this.generationSubscription?.unsubscribe();
    this.generationPhase = 'cancelled';
    this.generationStatus = 'Generation cancelled';
    this.activePage = 'create';
    this.createStep = 3;
    this.formError = 'Generation was cancelled in this browser. The backend may continue processing; retrying the unchanged request is safe.';
  }

  private hydrateProjectPlan(project: Project): void {
    this.zipDownloadError = '';
    try {
      const raw =
        typeof project.generatedPlan === 'string'
          ? JSON.parse(project.generatedPlan)
          : project.generatedPlan;

      this.parsedPlan = raw || null;

      if (this.parsedPlan?.files?.length) {
        const tree = new Map<string, ProjectFile>();
        for (const file of this.parsedPlan.files) {
          const segments = file.path.replace(/\\/g, '/').split('/').filter(Boolean);
          let parentPath = '';
          segments.slice(0, -1).forEach((segment, depth) => {
            parentPath = parentPath ? `${parentPath}/${segment}` : segment;
            if (!tree.has(parentPath)) {
              tree.set(parentPath, { path: parentPath, name: segment, folder: true, depth });
            }
          });
          tree.set(file.path, {
            path: file.path,
            name: segments.at(-1) || file.path,
            folder: false,
            depth: Math.max(0, segments.length - 1),
            content: file.content,
          });
        }
        this.dynamicFiles = [...tree.values()];
        this.selectedFilePath = this.parsedPlan.files[0].path;
      } else {
        this.dynamicFiles = [];
        this.selectedFilePath = '';
      }

      this.safePreviewHtml = this.parsedPlan?.previewHtml
        ? this.sanitizer.bypassSecurityTrustHtml(this.parsedPlan.previewHtml)
        : '';
    } catch {
      this.parsedPlan = null;
      this.dynamicFiles = [];
      this.safePreviewHtml = '';
      this.zipDownloadError = 'This saved project data is invalid, so a ZIP cannot be prepared.';
    }
  }

  copyActiveFile(): void {
    navigator.clipboard.writeText(this.selectedFileContent);
    this.codeCopied = true;
    setTimeout(() => (this.codeCopied = false), 2000);
  }

  async downloadProjectZip(): Promise<void> {
    if (!this.currentProject || !this.parsedPlan || this.zipDownloading) return;
    this.zipDownloading = true;
    this.zipDownloadError = '';
    let url = '';
    try {
      if (!Array.isArray(this.parsedPlan.files) || !this.parsedPlan.files.length) {
        throw new Error('No generated source files are available for this project.');
      }
      const entries: ProjectZipEntry[] = this.dynamicFiles
        .filter((file) => !file.folder)
        .map((file) => ({ path: file.path, content: file.content }));
      if (Object.prototype.hasOwnProperty.call(this.parsedPlan, 'databaseSchemaSql')) {
        entries.push({ path: 'database/schema.sql', content: this.parsedPlan.databaseSchemaSql });
      }
      if (Object.prototype.hasOwnProperty.call(this.parsedPlan, 'databaseSchema')) {
        const schemaPath = this.currentProject.stack.db === 'MongoDB'
          ? 'database/schema.md'
          : 'database/schema.txt';
        entries.push({
          path: schemaPath,
          content: databaseSchemaText(this.parsedPlan.databaseSchema, schemaPath),
        });
      }
      if (Object.prototype.hasOwnProperty.call(this.parsedPlan, 'previewHtml')) {
        entries.push({ path: 'preview/index.html', content: this.parsedPlan.previewHtml });
      }

      const blob = await createProjectZip(entries);
      url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${this.slug(this.currentProject.name)}-fullstack.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'An unexpected error occurred.';
      this.zipDownloadError = `Could not prepare the ZIP: ${detail}`;
    } finally {
      this.zipDownloading = false;
      if (url) URL.revokeObjectURL(url);
    }
  }

  editProject(project: Project): void {
    this.editingProjectId = project.id;
    this.projectName = project.name;
    this.prompt = project.prompt;
    this.stack = { ...project.stack };
    this.paletteChoice = 'prompt';
    this.formError = '';
    this.createStep = 1;
    this.activePage = 'create';
  }

  cancelEdit(): void {
    this.editingProjectId = null;
    this.formError = '';
    this.activePage = 'history';
  }

  async deleteProject(project: Project): Promise<void> {
    const confirmed = await this.feedback.confirm({
      title: 'Delete project?',
      message: `“${project.name}” will be removed from this workspace. This action cannot be undone.`,
      confirmLabel: 'Delete project',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.projectService.deleteProject(project.id).subscribe({
      next: () => {
        this.projects = this.projects.filter((item) => item.id !== project.id);
        if (this.currentProject?.id === project.id) {
          this.currentProject = this.projects[0] ?? null;
          if (this.currentProject) {
            this.hydrateProjectPlan(this.currentProject);
          } else {
            this.parsedPlan = null;
            this.dynamicFiles = [];
            this.selectedFilePath = '';
            this.safePreviewHtml = '';
          }
        }
        this.feedback.notify(`“${project.name}” was removed from this workspace.`, 'success');
      },
      error: () => {
        this.feedback.notify(`Could not delete “${project.name}”. Please try again.`, 'error');
      },
    });
  }

  duplicateProject(project: Project): void {
    this.projectService.duplicateProject(project.id).subscribe({
      next: (response) => {
        const copy = this.mapProject(response);
        this.projects = this.uniqueProjects([copy, ...this.projects]);
        this.feedback.notify(`“${copy.name}” was duplicated.`, 'success');
      },
      error: () => {
        this.feedback.notify(`Could not duplicate “${project.name}”. Please try again.`, 'error');
      },
    });
  }

  openProject(project: Project): void {
    this.currentProject = project;
    this.projectName = project.name;
    this.prompt = project.prompt;
    this.stack = { ...project.stack };
    this.hydrateProjectPlan(project);
    this.activePage = 'architecture';
  }

  selectFile(file: ProjectFile): void {
    if (file.folder) return;
    this.selectedFilePath = file.path;
  }

  exportJson(): void {
    if (!this.currentProject || typeof document === 'undefined') return;
    const payload = {
      project: this.currentProject,
      plan: this.parsedPlan,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${this.slug(this.currentProject.name)}-blueprint.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  toggleAssistant(): void {
    this.chatOpen = !this.chatOpen;
  }

  sendChatMessage(): void {
    const text = this.chatMessage.trim();
    if (!text || this.chatWaiting) return;

    this.chatMessages.push({
      id: ++this.chatMessageId,
      role: 'user',
      text,
    });
    this.chatMessage = '';
    this.chatWaiting = true;

    this.chatTimer = setTimeout(() => {
      this.chatMessages.push({
        id: ++this.chatMessageId,
        role: 'assistant',
        text: this.createDemoReply(text),
      });
      this.chatWaiting = false;
    }, 600);
  }

  private createDemoReply(message: string): string {
    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes('stack') || lowerMessage.includes('technology')) {
      return `Your selected stack is ${this.stack.front}, ${this.stack.back}, and ${this.stack.db}. Click "Generate full-stack project" in Step 3 to synthesize source files for this stack.`;
    }
    return 'Describe your core modules, user roles, and database entities in the Create Project step, and the AI engine will generate complete code and a live UI preview.';
  }

  private slug(value: string): string {
    return (
      value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'my-project'
    );
  }

  private mapProject(item: GeneratedProject): Project {
    return {
      id: item.id,
      name: item.title || 'Untitled Project',
      prompt: item.prompt || '',
      stack: {
        front: item.frontend || 'Angular',
        back: item.backend || 'Spring Boot',
        db: item.database || 'MySQL',
      },
      date: item.createdAt ? new Date(item.createdAt).toLocaleString() : '',
      generatedPlan: item.generatedPlan,
    };
  }

  private uniqueProjects(projects: Project[]): Project[] {
    return [...new Map(projects.map((project) => [project.id, project])).values()];
  }
}
