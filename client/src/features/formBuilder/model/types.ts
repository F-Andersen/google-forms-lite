import type { QuestionType } from '@forms/shared';

/** Client-side ids keep React keys and drag-and-drop stable while the form is unsaved. */
export interface DraftOption {
  id: string;
  label: string;
}

export interface DraftQuestion {
  id: string;
  type: QuestionType;
  title: string;
  required: boolean;
  /**
   * Kept even when the type is switched to TEXT/DATE, so switching back restores them.
   * Only sent to the server for choice questions.
   */
  options: DraftOption[];
}

export interface FormBuilderState {
  title: string;
  description: string;
  questions: DraftQuestion[];
  /** Validation errors are shown only after the first save attempt. */
  showErrors: boolean;
  /** A createForm request for this draft is in flight. */
  isSaving: boolean;
}

export interface QuestionFieldErrors {
  title?: string;
  options?: string;
  /** Errors of individual options keyed by option id. */
  optionErrors: Record<string, string>;
}
