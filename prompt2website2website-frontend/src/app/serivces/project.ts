import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, timeout } from 'rxjs';
import { API_BASE_URL } from './api-config';

export interface GeneratedProject {
  id: number;
  title: string;
  projectName?: string;
  prompt?: string;
  frontend?: string;
  backend?: string;
  database?: string;
  status?: string;
  generatedPlan?: string;
  createdAt?: string;
}

export interface ProjectColorPalette {
  name: string;
  primary?: string;
  secondary?: string;
  accent?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private baseUrl = `${API_BASE_URL}/api/projects`;

  // Holds the newly generated or currently opened project across Generator & Workspace
  private activeProjectSubject = new BehaviorSubject<GeneratedProject | null>(null);
  activeProject$ = this.activeProjectSubject.asObservable();

  constructor(private http: HttpClient) {}

  generateProject(payload: {
    title: string;
    prompt: string;
    frontend: string;
    backend: string;
    database: string;
    colorPalette?: ProjectColorPalette;
  }, idempotencyKey: string = globalThis.crypto.randomUUID()): Observable<GeneratedProject> {
    return this.http.post<GeneratedProject>(
      `${this.baseUrl}/generate`,
      payload,
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    ).pipe(
      timeout({ first: 120_000 }),
      tap((project) => this.setActiveProject(project))
    );
  }

  getProjects(): Observable<GeneratedProject[]> {
    return this.http.get<GeneratedProject[]>(this.baseUrl);
  }

  getProjectById(id: number | string): Observable<GeneratedProject> {
    return this.http.get<GeneratedProject>(`${this.baseUrl}/${id}`).pipe(
      tap((project) => this.setActiveProject(project))
    );
  }

  duplicateProject(id: number): Observable<GeneratedProject> {
    return this.http.post<GeneratedProject>(`${this.baseUrl}/${id}/duplicate`, {});
  }

  deleteProject(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  setActiveProject(project: GeneratedProject) {
    this.activeProjectSubject.next(project);
  }

  getActiveProject(): GeneratedProject | null {
    return this.activeProjectSubject.value;
  }
}
