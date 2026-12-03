import { isChoiceQuestionType } from '@forms/shared';
import type { FieldErrors, MutationCreateFormArgs } from '@forms/shared';
import type { DraftQuestion, FormBuilderState, QuestionFieldErrors } from './types';

/** Draft -> createForm variables (the exact payload validated on both client and server). */
export const draftToCreateFormVariables = ({
  title,
  description,
  questions,
}: Pick<FormBuilderState, 'title' | 'description' | 'questions'>): MutationCreateFormArgs => ({
  title: title.trim(),
  description: description.trim() || null,
  questions: questions.map(({ type, title: questionTitle, required, options }) => ({
    type,
    title: questionTitle.trim(),
    required,
    ...(isChoiceQuestionType(type) && { options: options.map(({ label }) => label.trim()) }),
  })),
});

const EMPTY_QUESTION_ERRORS: QuestionFieldErrors = { optionErrors: {} };

/**
 * Validation keys are index based ("questions.2.options.1") because that is what the server sees;
 * the builder addresses questions and options by id, so map them back.
 */
export const pickQuestionErrors = (
  errors: FieldErrors,
  index: number,
  question: DraftQuestion,
): QuestionFieldErrors => {
  const prefix = `questions.${index}`;
  const optionErrors: Record<string, string> = {};
  question.options.forEach((option, optionIndex) => {
    const message = errors[`${prefix}.options.${optionIndex}`];
    if (message) optionErrors[option.id] = message;
  });

  const title = errors[`${prefix}.title`];
  const options = errors[`${prefix}.options`];
  if (!title && !options && Object.keys(optionErrors).length === 0) return EMPTY_QUESTION_ERRORS;
  return { title, options, optionErrors };
};
