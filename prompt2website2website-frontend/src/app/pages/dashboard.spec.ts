import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import JSZip from 'jszip';
import { provideRouter } from '@angular/router';
import { Observable, of, TimeoutError, throwError } from 'rxjs';
import { AuthApiService, UserResponse } from '../serivces/auth';
import { GeneratedProject, ProjectService } from '../serivces/project';
import { UiFeedbackService } from '../serivces/ui-feedback';
import { DashboardComponent } from './dashboard';

describe('DashboardComponent', () => {
  const user = signal<UserResponse | null>(null);
  let fixture: ComponentFixture<DashboardComponent>;
  let projectService: {
    getProjects: ReturnType<typeof vi.fn>;
    generateProject: ReturnType<typeof vi.fn>;
    duplicateProject: ReturnType<typeof vi.fn>;
    deleteProject: ReturnType<typeof vi.fn>;
  };
  let feedback: { notify: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    user.set({
      id: 5,
      name: 'Taylor Green',
      email: 'taylor@example.com',
    });
    projectService = {
      getProjects: vi.fn(() => of([])),
      generateProject: vi.fn(),
      duplicateProject: vi.fn(),
      deleteProject: vi.fn(),
    };
    feedback = { notify: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthApiService, useValue: { currentUserProfile: user } },
        { provide: ProjectService, useValue: projectService },
        { provide: UiFeedbackService, useValue: feedback },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
  });

  it('shows the signed-in user and an initial from the same display name', () => {
    expect(
      fixture.nativeElement.querySelector('.user-name')?.textContent?.trim(),
    ).toBe('Taylor Green');
    expect(
      fixture.nativeElement.querySelector('.avatar')?.textContent?.trim(),
    ).toBe('T');
  });

  it('uses the email for both the display name and initial when no name is available', () => {
    user.set({ id: 5, name: ' ', email: 'taylor@example.com' });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.user-name')?.textContent?.trim(),
    ).toBe('taylor@example.com');
    expect(
      fixture.nativeElement.querySelector('.avatar')?.textContent?.trim(),
    ).toBe('T');
  });

  it('sends the prompt and stack and renders returned files in an isolated iframe', () => {
    const plan = {
      projectName: 'Book tracker',
      files: [
        {
          path: 'frontend/src/app.ts',
          language: 'typescript',
          content: 'export const bookTracker = true;',
        },
      ],
      previewHtml: '<!doctype html><html><body>Personal book tracker</body></html>',
    };
    const response: GeneratedProject = {
      id: 21,
      title: 'Book tracker',
      prompt: 'Track books and reading progress',
      frontend: 'Vue.js',
      backend: 'Django',
      database: 'MongoDB',
      generatedPlan: JSON.stringify(plan),
    };
    projectService.generateProject.mockReturnValue(of(response));
    fixture.componentInstance.projectName = response.title;
    fixture.componentInstance.prompt = 'Track books and reading progress';
    fixture.componentInstance.stack = {
      front: 'Vue.js',
      back: 'Django',
      db: 'MongoDB',
    };

    fixture.componentInstance.generate();
    fixture.detectChanges();

    expect(projectService.generateProject).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.paletteChoice).toBe('prompt');
    expect(projectService.generateProject).toHaveBeenCalledWith(
      {
        title: response.title,
        prompt: 'Track books and reading progress',
        frontend: 'Vue.js',
        backend: 'Django',
        database: 'MongoDB',
      },
      expect.stringMatching(/^[0-9a-f-]{36}$/i),
    );
    expect(fixture.componentInstance.generating).toBe(false);
    expect(fixture.componentInstance.projects).toHaveLength(1);
    expect(
      fixture.componentInstance.dynamicFiles.find((file) => file.path === plan.files[0].path)?.content,
    ).toBe(plan.files[0].content);
    expect(fixture.nativeElement.querySelectorAll('.summary-tech app-tech-logo svg')).toHaveLength(3);
    expect(fixture.nativeElement.querySelector('.code-preview code')?.textContent)
      .toContain(plan.files[0].content);
    const selectedFilePath = fixture.componentInstance.selectedFilePath;
    const folder = fixture.componentInstance.dynamicFiles.find((file) => file.folder);
    expect(folder).toBeDefined();
    fixture.componentInstance.selectFile(folder!);
    expect(fixture.componentInstance.selectedFilePath).toBe(selectedFilePath);
    const preview = fixture.nativeElement.querySelector('iframe') as HTMLIFrameElement;
    expect(preview.getAttribute('sandbox')).toBe('allow-scripts');
    expect(preview.getAttribute('srcdoc')).toContain('Personal book tracker');
  });

  it('previews and sends a selected named palette', () => {
    projectService.generateProject.mockReturnValue(new Observable<GeneratedProject>(() => undefined));
    fixture.componentInstance.activePage = 'create';
    fixture.componentInstance.createStep = 2;
    fixture.componentInstance.projectName = 'Ocean tracker';
    fixture.componentInstance.prompt = 'Track ocean temperatures';
    fixture.componentInstance.paletteChoice = 'ocean';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('input[name="paletteChoice"][value="ocean"]').checked)
      .toBe(true);
    expect(fixture.nativeElement.querySelectorAll('.palette-card .palette-swatch').length)
      .toBeGreaterThan(0);
    expect(fixture.nativeElement.querySelector('.palette-sample')?.getAttribute('aria-label'))
      .toContain('Ocean');

    fixture.componentInstance.generate();
    expect(projectService.generateProject).toHaveBeenCalledWith(
      expect.objectContaining({ colorPalette: { name: 'Ocean' } }),
      expect.any(String),
    );
    fixture.destroy();
  });

  it('sends the explicitly selected default palette while prompt colors remain omitted by default', () => {
    projectService.generateProject.mockReturnValue(new Observable<GeneratedProject>(() => undefined));
    fixture.componentInstance.projectName = 'Default palette app';
    fixture.componentInstance.prompt = 'Build a simple notes app';
    fixture.componentInstance.paletteChoice = 'default';

    fixture.componentInstance.generate();

    expect(projectService.generateProject.mock.calls[0][0]).toEqual(expect.objectContaining({
      colorPalette: { name: 'Default' },
    }));
    fixture.destroy();
  });

  it('sends valid custom colors and rejects invalid custom color values before requesting generation', () => {
    projectService.generateProject.mockReturnValue(new Observable<GeneratedProject>(() => undefined));
    fixture.componentInstance.projectName = 'Custom palette app';
    fixture.componentInstance.prompt = 'Build a notes app';
    fixture.componentInstance.paletteChoice = 'custom';
    fixture.componentInstance.customPalette = {
      primary: '#123456',
      secondary: '#ABCDEF',
      accent: '#987654',
    };

    fixture.componentInstance.generate();

    expect(projectService.generateProject.mock.calls[0][0]).toEqual(expect.objectContaining({
      colorPalette: {
        name: 'Custom',
        primary: '#123456',
        secondary: '#ABCDEF',
        accent: '#987654',
      },
    }));
    fixture.destroy();
  });

  it('blocks custom palette requests with malformed colors', () => {
    fixture.componentInstance.activePage = 'create';
    fixture.componentInstance.createStep = 2;
    fixture.componentInstance.projectName = 'Invalid palette app';
    fixture.componentInstance.prompt = 'Build a notes app';
    fixture.componentInstance.paletteChoice = 'custom';
    fixture.componentInstance.customPalette.primary = 'blue';

    fixture.componentInstance.generate();
    fixture.detectChanges();

    expect(projectService.generateProject).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('#RRGGBB');
    expect(fixture.componentInstance.generating).toBe(false);
  });

  it('clears loading and displays the actionable provider quota error', () => {
    projectService.generateProject.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 429,
        statusText: 'Too Many Requests',
        error: {
          message: 'The AI provider API project has exhausted its quota or billing limit. Check the project billing status.',
        },
      })),
    );
    fixture.componentInstance.projectName = 'Book tracker';
    fixture.componentInstance.prompt = 'Track books';

    fixture.componentInstance.generate();

    expect(fixture.componentInstance.generating).toBe(false);
    expect(fixture.componentInstance.generationPhase).toBe('failed');
    expect(fixture.componentInstance.formError).toContain('exhausted its quota or billing limit');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('exhausted its quota or billing limit');
  });

  it('displays a temporary provider rate limit and its retry guidance', () => {
    projectService.generateProject.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 429,
        statusText: 'Too Many Requests',
        error: {
          message: 'The AI provider rate limit was reached (requests-per-minute or tokens-per-minute). Wait for the provider limit window to reset, then retry.',
        },
      })),
    );
    fixture.componentInstance.projectName = 'Book tracker';
    fixture.componentInstance.prompt = 'Track books';

    fixture.componentInstance.generate();
    fixture.detectChanges();

    expect(fixture.componentInstance.generating).toBe(false);
    expect(fixture.componentInstance.formError).toContain('rate limit');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Wait for the provider limit window to reset');
  });

  it('shows a safe provider generation failure without creating a project', () => {
    projectService.generateProject.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 502,
        statusText: 'Bad Gateway',
        error: {
          message: 'OpenAI returned an incomplete or invalid project. Please retry generation.',
        },
      })),
    );
    fixture.componentInstance.projectName = 'Issue tracker';
    fixture.componentInstance.prompt = 'Track issues';

    fixture.componentInstance.generate();
    fixture.detectChanges();

    expect(fixture.componentInstance.generating).toBe(false);
    expect(fixture.componentInstance.projects).toEqual([]);
    expect(fixture.componentInstance.formError)
      .toContain('incomplete or invalid project');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Please retry generation');
  });

  it('shows an honest indeterminate status and ignores duplicate submissions', () => {
    projectService.generateProject.mockReturnValue(
      new Observable<GeneratedProject>(() => undefined),
    );
    fixture.componentInstance.projectName = 'Book tracker';
    fixture.componentInstance.prompt = 'Track books';
    fixture.componentInstance.stack = { front: 'Vue.js', back: 'Django', db: 'MongoDB' };

    fixture.componentInstance.generate();
    expect(fixture.componentInstance.generationPhase).toBe('generating');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.generation-view')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.generation-view h1').textContent).toContain('Book tracker');
    expect(fixture.nativeElement.querySelector('.generation-stack').textContent)
      .toContain('Vue.js');
    expect(fixture.nativeElement.querySelectorAll('.generation-stack app-tech-logo svg')).toHaveLength(3);
    expect(fixture.nativeElement.querySelector('[role="progressbar"]').getAttribute('aria-valuenow'))
      .toBeNull();
    expect(fixture.nativeElement.querySelector('.task-list')).toBeNull();
    fixture.componentInstance.generate();
    expect(projectService.generateProject).toHaveBeenCalledTimes(1);
    fixture.destroy();
  });

  it('cancels the request, exits loading, and explains that backend work may continue', () => {
    let requestCancelled = false;
    projectService.generateProject.mockReturnValue(
      new Observable<GeneratedProject>(() => () => {
        requestCancelled = true;
      }),
    );
    fixture.componentInstance.projectName = 'Book tracker';
    fixture.componentInstance.prompt = 'Track books';

    fixture.componentInstance.generate();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.generation-cancel') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(requestCancelled).toBe(true);
    expect(fixture.componentInstance.generating).toBe(false);
    expect(fixture.componentInstance.generationPhase).toBe('cancelled');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('backend may continue processing');
  });

  it('rejects a response without generated files and clears loading', () => {
    projectService.generateProject.mockReturnValue(of({
      id: 22,
      title: 'Book tracker',
      generatedPlan: JSON.stringify({ files: [] }),
    } satisfies GeneratedProject));
    fixture.componentInstance.projectName = 'Book tracker';
    fixture.componentInstance.prompt = 'Track books';

    fixture.componentInstance.generate();

    expect(fixture.componentInstance.generating).toBe(false);
    expect(fixture.componentInstance.generationPhase).toBe('failed');
    expect(fixture.componentInstance.formError).toContain('usable source files');
  });

  it('uses only backend history and deduplicates by ID without collapsing same-title projects', () => {
    const sameTitle: GeneratedProject = {
      id: 32,
      title: 'Job Portal',
      prompt: 'A separate portal',
    };
    projectService.getProjects.mockReturnValue(of([
      { id: 31, title: 'Job Portal', prompt: 'First portal' },
      sameTitle,
      { ...sameTitle, prompt: 'Repeated API row' },
    ]));
    localStorage.setItem('p2w-projects', JSON.stringify([
      { id: 999, name: 'Browser-only project', prompt: 'Not on backend', stack: {} },
    ]));

    fixture.componentInstance.ngOnInit();

    expect(fixture.componentInstance.projects.map((project) => project.id)).toEqual([31, 32]);
    expect(fixture.componentInstance.projects.map((project) => project.name)).toEqual([
      'Job Portal',
      'Job Portal',
    ]);
    expect(localStorage.getItem('p2w-projects')).toBeNull();
  });

  it('does not insert cached demo history when the backend returns no projects', () => {
    localStorage.setItem('p2w-projects', JSON.stringify([
      { id: 999, name: 'Job Portal', prompt: 'Legacy browser data', stack: {} },
    ]));
    projectService.getProjects.mockReturnValue(of([]));

    fixture.componentInstance.ngOnInit();

    expect(fixture.componentInstance.projects).toEqual([]);
    expect(fixture.componentInstance.currentProject).toBeNull();
    expect(localStorage.getItem('p2w-projects')).toBeNull();
  });

  it('reports timeout honestly and releases the generation state', () => {
    projectService.generateProject.mockReturnValue(throwError(() => new TimeoutError()));
    fixture.componentInstance.projectName = 'Book tracker';
    fixture.componentInstance.prompt = 'Track books';

    fixture.componentInstance.generate();

    expect(fixture.componentInstance.generating).toBe(false);
    expect(fixture.componentInstance.generationPhase).toBe('timeout');
    expect(fixture.componentInstance.formError).toContain('request timed out');
    expect(fixture.componentInstance.formError).toContain('retry this unchanged request safely');
  });

  it('reuses the idempotency key when retrying an unchanged timed-out submission', () => {
    const response: GeneratedProject = {
      id: 21,
      title: 'Book tracker',
      prompt: 'Track books',
      generatedPlan: JSON.stringify({
        files: [{ path: 'src/main.ts', content: 'export const app = true;' }],
        previewHtml: '<!doctype html><html><body>Book tracker</body></html>',
      }),
    };
    const keys: string[] = [];
    projectService.generateProject.mockImplementation((_payload, key: string) => {
      keys.push(key);
      return keys.length === 1
        ? throwError(() => new TimeoutError())
        : of(response);
    });
    fixture.componentInstance.projectName = 'Book tracker';
    fixture.componentInstance.prompt = 'Track books';

    fixture.componentInstance.generate();
    fixture.componentInstance.generate();

    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
    expect(fixture.componentInstance.projects.map((project) => project.id)).toEqual([21]);
  });

  it('catches ZIP-generation failures and restores the download button', async () => {
    const component = fixture.componentInstance;
    component.activePage = 'architecture';
    component.currentProject = {
      id: 33,
      name: 'ZIP failure',
      prompt: 'Build a simple app',
      stack: { front: 'React', back: 'Node.js', db: 'MongoDB' },
      date: '',
    };
    component.parsedPlan = {
      files: [{ path: 'src/main.js', content: 'console.log("ready");' }],
    };
    component.dynamicFiles = [{
      path: 'src/main.js',
      name: 'main.js',
      folder: false,
      depth: 0,
      content: 'console.log("ready");',
    }];
    fixture.detectChanges();
    const generateSpy = vi.spyOn(JSZip.prototype, 'generateAsync')
      .mockRejectedValue(new Error('compression failed'));

    await component.downloadProjectZip();
    generateSpy.mockRestore();
    fixture.detectChanges();

    expect(component.zipDownloading).toBe(false);
    expect(component.zipDownloadError).toContain('Could not prepare the ZIP');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('compression failed');
    expect(fixture.nativeElement.querySelector('.architecture-top .button-primary')?.disabled)
      .toBe(false);
  });
});
