import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { GeneratedProject, ProjectService } from '../../serivces/project';
import { UiFeedbackService } from '../../serivces/ui-feedback';
import { TechLogoComponent } from '../../shared/tech-logo';
import { createProjectZip, databaseSchemaText, ProjectZipEntry } from '../../shared/project-zip';

interface GeneratedFile {
  path: string;
  language?: string;
  content: string;
}

interface ParsedPlan {
  projectName?: string;
  description?: string;
  modules?: string[];
  features?: string[];
  fileStructure?: string[];
  apis?: { method: string; endpoint: string; description: string }[];
  entities?: { name: string; fields: string[] }[];
  databaseSchemaSql?: unknown;
  databaseSchema?: unknown;
  files?: GeneratedFile[];
  previewHtml?: string;
}

@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [CommonModule, RouterLink, TechLogoComponent],
  templateUrl: './workspace.html',
  styleUrl: './workspace.css',
})
export class Workspace implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly projectService = inject(ProjectService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly feedback = inject(UiFeedbackService);
  private projectsSubscription?: Subscription;

  projects: GeneratedProject[] = [];
  selectedProject: GeneratedProject | null = null;
  plan: ParsedPlan | null = null;
  selectedFile: GeneratedFile | null = null;
  safePreviewHtml: SafeHtml | null = null;
  loading = true;
  copied = false;
  loadError = '';
  projectError = '';
  zipDownloadError = '';
  zipDownloading = false;
  hasInvalidGeneratedFiles = false;
  copyTimer?: ReturnType<typeof setTimeout>;

  get databaseSchema(): string {
    const schema = this.plan?.databaseSchema || this.plan?.databaseSchemaSql;
    if (schema === undefined || schema === null) return '';
    try {
      return databaseSchemaText(schema, 'database/schema');
    } catch {
      return '';
    }
  }

  get databaseSchemaLabel(): string {
    return this.selectedProject?.database === 'MongoDB' ? 'MongoDB document schema' : 'Database schema';
  }

  ngOnInit(): void {
    this.projectsSubscription = this.projectService.getProjects().subscribe({
      next: (list) => {
        this.projects = [...new Map(list.map((project) => [project.id, project])).values()];
        const idParam = this.route.snapshot.paramMap.get('id');
        const selected = idParam
          ? this.projects.find((project) => String(project.id) === idParam)
          : this.projects[0];
        this.loading = false;
        if (selected) {
          this.selectProject(selected);
        }
      },
      error: () => {
        this.loading = false;
        this.loadError = 'Could not load your projects. Check your connection and try again.';
      },
    });
  }

  ngOnDestroy(): void {
    this.projectsSubscription?.unsubscribe();
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
    }
  }

  selectProject(project: GeneratedProject): void {
    this.selectedProject = project;
    this.copied = false;
    this.projectError = '';
    this.zipDownloadError = '';
    this.hasInvalidGeneratedFiles = false;
    this.plan = null;
    this.selectedFile = null;
    this.safePreviewHtml = null;

    try {
      const raw: unknown = typeof project.generatedPlan === 'string'
        ? JSON.parse(project.generatedPlan)
        : project.generatedPlan;
      if (!raw || typeof raw !== 'object') {
        throw new Error('No generated project data was saved.');
      }

      const parsed = raw as ParsedPlan;
      const rawFiles = Array.isArray(parsed.files) ? parsed.files : [];
      this.hasInvalidGeneratedFiles = !Array.isArray(parsed.files) || rawFiles.length === 0
        || rawFiles.some((file) =>
          !file || typeof file.path !== 'string' || !file.path.trim()
          || typeof file.content !== 'string');
      const files = rawFiles.filter((file) =>
        !!file && typeof file.path === 'string' && file.path.trim().length > 0
        && typeof file.content === 'string');
      this.plan = { ...parsed, files };
      this.selectedFile = files[0] ?? null;
      if (typeof parsed.previewHtml === 'string' && parsed.previewHtml.trim()) {
        this.safePreviewHtml = this.sanitizer.bypassSecurityTrustHtml(parsed.previewHtml);
      }
      if (this.hasInvalidGeneratedFiles) {
        this.zipDownloadError = 'ZIP download is unavailable because generated source files are missing or have unsupported content.';
      }
      if (!files.length && !this.safePreviewHtml) {
        this.projectError = 'This saved project has no usable generated files or preview.';
      }
    } catch {
      this.projectError = 'The saved project data is incomplete or invalid. No sample files or preview were substituted.';
    }
  }

  selectFile(file: GeneratedFile): void {
    this.selectedFile = file;
    this.copied = false;
  }

  async copyCode(): Promise<void> {
    if (!this.selectedFile?.content) return;
    try {
      await navigator.clipboard.writeText(this.selectedFile.content);
      this.copied = true;
      if (this.copyTimer) clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => {
        this.copied = false;
      }, 2000);
    } catch {
      this.feedback.notify('Could not copy this file. Select and copy the code manually.', 'error');
    }
  }

  async downloadZip(): Promise<void> {
    if (!this.plan || this.zipDownloading || this.hasInvalidGeneratedFiles) return;
    this.zipDownloading = true;
    this.zipDownloadError = '';
    let url = '';
    try {
      const entries: ProjectZipEntry[] = (this.plan.files ?? []).map((file) => ({
        path: file.path,
        content: file.content,
      }));
      if (Object.prototype.hasOwnProperty.call(this.plan, 'databaseSchemaSql')) {
        entries.push({ path: 'database/schema.sql', content: this.plan.databaseSchemaSql });
      }
      if (Object.prototype.hasOwnProperty.call(this.plan, 'databaseSchema')) {
        const schemaPath = this.selectedProject?.database === 'MongoDB'
          ? 'database/schema.md'
          : 'database/schema.txt';
        entries.push({
          path: schemaPath,
          content: databaseSchemaText(this.plan.databaseSchema, schemaPath),
        });
      }
      if (Object.prototype.hasOwnProperty.call(this.plan, 'previewHtml')) {
        entries.push({ path: 'preview/index.html', content: this.plan.previewHtml });
      }

      const blob = await createProjectZip(entries);
      url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const slug = (this.selectedProject?.title || this.plan.projectName || 'prompt2website-app')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      anchor.href = url;
      anchor.download = `${slug}.zip`;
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
}
