import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api-config';
import { ProjectService } from './project';

describe('ProjectService', () => {
  let service: ProjectService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProjectService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('sends the prompt and selected stack to the backend generation endpoint and stores its response', () => {
    const payload = {
      title: 'Book tracker',
      prompt: 'Track books, reading status, and personal notes',
      frontend: 'Vue.js',
      backend: 'Django',
      database: 'MongoDB',
      colorPalette: { name: 'Ocean' },
    };
    const response = {
      id: 8,
      title: payload.title,
      prompt: payload.prompt,
      frontend: payload.frontend,
      backend: payload.backend,
      database: payload.database,
      generatedPlan: 'persisted-plan',
    };
    let received: unknown;

    const idempotencyKey = '985d5878-7648-4fa5-a9ae-c291a550ec50';
    service.generateProject(payload, idempotencyKey).subscribe((project) => {
      received = project;
    });

    const request = http.expectOne(`${API_BASE_URL}/api/projects/generate`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    expect(request.request.headers.get('Idempotency-Key')).toBe(idempotencyKey);
    request.flush(response);

    expect(received).toEqual(response);
    expect(service.getActiveProject()).toEqual(response);
  });
});
