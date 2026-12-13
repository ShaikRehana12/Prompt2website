import { ComponentFixture, TestBed } from '@angular/core/testing';
import JSZip from 'jszip';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { GeneratedProject, ProjectService } from '../../serivces/project';
import { UiFeedbackService } from '../../serivces/ui-feedback';
import { Workspace } from './workspace';

describe('Workspace', () => {
  let component: Workspace;
  let fixture: ComponentFixture<Workspace>;
  let projectService: { getProjects: ReturnType<typeof vi.fn> };

  const project = (
    id: number,
    title: string,
    plan: Record<string, unknown> = {},
  ): GeneratedProject => ({
    id,
    title,
    prompt: `Build ${title}`,
    frontend: 'React',
    backend: 'Node.js',
    database: 'MongoDB',
    generatedPlan: JSON.stringify(plan),
  });

  beforeEach(async () => {
    projectService = { getProjects: vi.fn(() => of([])) };
    await TestBed.configureTestingModule({
      imports: [Workspace],
      providers: [
        provideRouter([]),
        { provide: ProjectService, useValue: projectService },
        { provide: UiFeedbackService, useValue: { notify: vi.fn() } },
      ],
    }).compileComponents();
  });

  function createWorkspace(): void {
    fixture = TestBed.createComponent(Workspace);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('loads only backend projects and renders repeated IDs once without collapsing same-title projects', () => {
    const first = project(7, 'Job Portal', {
      files: [{ path: 'src/first.jsx', content: 'export default "first";' }],
    });
    const second = project(8, 'Job Portal', {
      files: [{ path: 'src/second.jsx', content: 'export default "second";' }],
    });
    projectService.getProjects.mockReturnValue(of([first, second, first]));

    createWorkspace();

    expect(projectService.getProjects).toHaveBeenCalledTimes(1);
    expect(component.projects.map((item) => item.id)).toEqual([7, 8]);
    expect(fixture.nativeElement.querySelectorAll('.project-picker option')).toHaveLength(2);
  });

  it('shows actual selected file content, generated preview in a sandbox, and Mongo document schema', () => {
    const saved = project(13, 'Issue tracker', {
      files: [
        { path: 'frontend/src/App.jsx', language: 'jsx', content: 'export default function App() { return "Issue tracker"; }' },
        { path: 'backend/src/server.js', language: 'javascript', content: 'app.listen(3000);' },
      ],
      databaseSchema: 'issues: { title: string, status: string }; index status',
      previewHtml: '<!doctype html><html><body>Issue tracker preview</body></html>',
    });
    projectService.getProjects.mockReturnValue(of([saved]));

    createWorkspace();

    expect(fixture.nativeElement.querySelector('.code-content')?.textContent)
      .toContain('export default function App()');
    expect(fixture.nativeElement.querySelector('.preview-pane iframe')?.getAttribute('sandbox'))
      .toBe('allow-scripts');
    expect(fixture.nativeElement.querySelector('.preview-pane iframe')?.getAttribute('srcdoc'))
      .toContain('Issue tracker preview');
    expect(fixture.nativeElement.querySelector('.detail-card .workspace-eyebrow')?.textContent)
      .toContain('MongoDB document schema');
    expect(fixture.nativeElement.querySelectorAll('.tech-icon[data-tech]')).toHaveLength(3);
    expect(fixture.nativeElement.querySelectorAll('.tech-icon svg')).toHaveLength(3);

    const fileButtons = fixture.nativeElement.querySelectorAll('.file-entry');
    fileButtons[1].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.code-content')?.textContent)
      .toContain('app.listen(3000)');
  });

  it('uses a visible fallback for legacy projects without stack metadata', () => {
    const saved: GeneratedProject = {
      ...project(14, 'Legacy project'),
      frontend: undefined,
      backend: undefined,
      database: undefined,
    };
    projectService.getProjects.mockReturnValue(of([saved]));

    createWorkspace();

    expect(fixture.nativeElement.querySelectorAll('.stack-chip strong'))
      .toHaveLength(3);
    expect(Array.from(fixture.nativeElement.querySelectorAll('.stack-chip strong'))
      .every((label: Element) => label.textContent?.trim() === 'Not specified'))
      .toBe(true);
    expect(Array.from(fixture.nativeElement.querySelectorAll('.tech-icon'))
      .every((logo: Element) => logo.getAttribute('data-tech') === 'Not specified'))
      .toBe(true);
  });

  it('does not insert demo projects when the backend history is empty', () => {
    projectService.getProjects.mockReturnValue(of([]));

    createWorkspace();

    expect(component.projects).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('No generated projects yet');
    expect(fixture.nativeElement.textContent).not.toContain('Job Portal');
  });

  it('shows a real project-load error instead of a fake workspace', () => {
    projectService.getProjects.mockReturnValue(throwError(() => new Error('network')));

    createWorkspace();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Could not load your projects');
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
  });

  it('keeps an accessible indeterminate loading state until backend history responds', () => {
    projectService.getProjects.mockReturnValue(NEVER);

    createWorkspace();

    expect(component.loading).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent)
      .toContain('Loading your workspace');
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
    fixture.destroy();
  });

  it('does not substitute sample files or preview when saved output is malformed', () => {
    const invalid = { ...project(15, 'Invalid output'), generatedPlan: '{' };
    projectService.getProjects.mockReturnValue(of([invalid]));

    createWorkspace();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No sample files or preview were substituted');
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('LIVE SYSTEM SIMULATION');
  });

  it('disables ZIP download and reports missing generated file content', () => {
    const invalid = project(16, 'Incomplete output', {
      files: [{ path: 'database/schema.txt', content: { collections: [] } }],
    });
    projectService.getProjects.mockReturnValue(of([invalid]));

    createWorkspace();

    expect(component.hasInvalidGeneratedFiles).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('generated source files are missing or have unsupported content');
    expect(fixture.nativeElement.querySelector('.workspace-actions button')?.disabled).toBe(true);
  });

  it('catches ZIP-generation failures and restores the download button', async () => {
    const saved = project(17, 'ZIP failure', {
      files: [{ path: 'src/main.js', content: 'console.log("ready");' }],
    });
    projectService.getProjects.mockReturnValue(of([saved]));
    createWorkspace();
    const generateSpy = vi.spyOn(JSZip.prototype, 'generateAsync')
      .mockRejectedValue(new Error('compression failed'));

    await component.downloadZip();
    generateSpy.mockRestore();
    fixture.detectChanges();

    expect(component.zipDownloading).toBe(false);
    expect(component.zipDownloadError).toContain('Could not prepare the ZIP');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('compression failed');
    expect(fixture.nativeElement.querySelector('.workspace-actions button')?.disabled).toBe(false);
  });
});
