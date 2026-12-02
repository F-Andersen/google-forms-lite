import { hasErrors, normalizeAnswerValues, validateAnswers } from '@forms/shared';
import type { AnswerInput, MutationSubmitResponseArgs } from '@forms/shared';
import { badUserInput } from '../errors';
import type { ResponseRecord } from '../models';
import type { ResponseRepository } from '../store/responseRepository';
import type { FormService } from './formService';
import type { Clock, IdGenerator } from './runtime';

const normalizeAnswers = (answers: readonly AnswerInput[]): AnswerInput[] =>
  answers
    .map(({ questionId, values }) => ({ questionId, values: normalizeAnswerValues(values) }))
    .filter(({ values }) => values.length > 0);

export class ResponseService {
  constructor(
    private readonly responses: ResponseRepository,
    private readonly forms: FormService,
    private readonly createId: IdGenerator,
    private readonly now: Clock,
  ) {}

  listByForm(formId: string): ResponseRecord[] {
    this.forms.getById(formId);
    return this.responses.findByFormId(formId);
  }

  countByForm(formId: string): number {
    return this.responses.countByFormId(formId);
  }

  submit({ formId, answers }: MutationSubmitResponseArgs): ResponseRecord {
    const form = this.forms.getById(formId);
    const normalized = normalizeAnswers(answers);

    const errors = validateAnswers(form.questions, normalized);
    if (hasErrors(errors)) throw badUserInput('Response is invalid', errors);

    // Store answers in the form's question order, regardless of the submitted order.
    const order = new Map(form.questions.map(({ id }, index) => [id, index]));
    const sorted = normalized.toSorted(
      (a, b) => (order.get(a.questionId) ?? 0) - (order.get(b.questionId) ?? 0),
    );

    return this.responses.insert({
      id: this.createId(),
      formId,
      answers: sorted,
      submittedAt: this.now().toISOString(),
    });
  }
}
