import type { QuestionType } from '@forms/shared';
import type { QueryError } from '../../../api/apiError';
import type { CreateFormMutationVariables } from '../../../api/formsApi';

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
  /** How the last save of this visit ended; kept here so it survives leaving the page mid-request. */
  lastSave: SaveOutcome | null;
}

export type SaveOutcome =
  | { status: 'created'; form: { id: string; title: string } }
  /** `variables` are exactly what the server rejected, to tell whether its field errors still apply. */
  | { status: 'failed'; error: QueryError; variables: CreateFormMutationVariables };

export interface QuestionFieldErrors {
  title?: string;
  options?: string;
  /** Errors of individual options keyed by option id. */
  optionErrors: Record<string, string>;
}
