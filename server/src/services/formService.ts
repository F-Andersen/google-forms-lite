import { hasErrors, isChoiceQuestionType, validateFormInput } from '@forms/shared';
import type { MutationCreateFormArgs, QuestionInput } from '@forms/shared';
import { badUserInput, notFound } from '../errors';
import type { FormRecord, QuestionRecord } from '../models';
import type { FormRepository } from '../store/formRepository';
import type { Clock, IdGenerator } from './runtime';

export class FormService {
  constructor(
    private readonly forms: FormRepository,
    private readonly createId: IdGenerator,
    private readonly now: Clock,
  ) {}

  list(): FormRecord[] {
    return this.forms.findAll();
  }

  findById(id: string): FormRecord | null {
    return this.forms.findById(id) ?? null;
  }

  getById(id: string): FormRecord {
    const form = this.forms.findById(id);
    if (!form) throw notFound('Form', id);
    return form;
  }

  getQuestion(formId: string, questionId: string): QuestionRecord {
    const question = this.getById(formId).questions.find(({ id }) => id === questionId);
    if (!question) throw notFound('Question', questionId);
    return question;
  }

  create({ title, description, questions }: MutationCreateFormArgs): FormRecord {
    const errors = validateFormInput({ title, description, questions });
    if (hasErrors(errors)) throw badUserInput('Form is invalid', errors);

    return this.forms.insert({
      id: this.createId(),
      title: title.trim(),
      description: description?.trim() || null,
      questions: (questions ?? []).map((question) => this.toQuestionRecord(question)),
      createdAt: this.now().toISOString(),
    });
  }

  private toQuestionRecord({ type, title, required, options }: QuestionInput): QuestionRecord {
    return {
      id: this.createId(),
      type,
      title: title.trim(),
      required: required ?? false,
      options: isChoiceQuestionType(type)
        ? (options ?? []).map((label) => ({ id: this.createId(), label: label.trim() }))
        : [],
    };
  }
}
