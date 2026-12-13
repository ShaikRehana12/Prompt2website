import { Injectable, signal } from '@angular/core';

export interface ConfirmationDialog {
  title: string;
  message: string;
  confirmLabel: string;
  tone: 'danger' | 'primary';
}

export interface UiToast {
  message: string;
  tone: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class UiFeedbackService {
  readonly confirmation = signal<ConfirmationDialog | null>(null);
  readonly toast = signal<UiToast | null>(null);

  private confirmationResolver?: (confirmed: boolean) => void;
  private toastTimer?: ReturnType<typeof setTimeout>;

  confirm(options: ConfirmationDialog): Promise<boolean> {
    this.resolveConfirmation(false);
    return new Promise((resolve) => {
      this.confirmationResolver = resolve;
      this.confirmation.set(options);
    });
  }

  resolveConfirmation(confirmed: boolean): void {
    const resolve = this.confirmationResolver;
    this.confirmationResolver = undefined;
    this.confirmation.set(null);
    resolve?.(confirmed);
  }

  notify(message: string, tone: UiToast['tone'] = 'info'): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast.set({ message, tone });
    this.toastTimer = setTimeout(() => {
      this.toast.set(null);
      this.toastTimer = undefined;
    }, 4200);
  }

  dismissToast(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = undefined;
    this.toast.set(null);
  }
}
