import { LIMITS, isChoiceQuestionType } from '../constants';
import type { QuestionInput } from '../generated/graphql';
import type { FieldErrors } from './types';

export interface FormInputLike {
  title: string;
  description?: string | null;
  questions?: readonly QuestionInput[] | null;
}

const validateOptions = (
  options: readonly string[] | null | undefined,
  path: string,
  errors: FieldErrors,
): void => {
  if (!options || options.length === 0) {
    errors[path] = 'Add at least one option';
    return;
  }
  if (options.length > LIMITS.optionsMax) {
    errors[path] = `No more than ${LIMITS.optionsMax} options`;
    return;
  }
  const seen = new Set<string>();
  options.forEach((rawLabel, index) => {
    const label = rawLabel.trim();
    const key = label.toLowerCase();
    if (!label) {
      errors[`${path}.${index}`] = 'Option cannot be empty';
    } else if (label.length > LIMITS.optionLabelMax) {
      errors[`${path}.${index}`] = `Up to ${LIMITS.optionLabelMax} characters`;
    } else if (seen.has(key)) {
      errors[`${path}.${index}`] = 'Duplicate option';
    }
    seen.add(key);
  });
};

const validateQuestion = (question: QuestionInput, index: number, errors: FieldErrors): void => {
  const path = `questions.${index}`;
  const title = question.title.trim();
  if (!title) {
    errors[`${path}.title`] = 'Question title is required';
  } else if (title.length > LIMITS.questionTitleMax) {
    errors[`${path}.title`] = `Up to ${LIMITS.questionTitleMax} characters`;
  }

  if (isChoiceQuestionType(question.type)) {
    validateOptions(question.options, `${path}.options`, errors);
  } else if (question.options && question.options.length > 0) {
    errors[`${path}.options`] = 'Options are only allowed for choice questions';
  }
};

/**
 * Validates a form definition.
 * Used by the builder before saving (instant feedback) and by the server in createForm (authority).
 */
export const validateFormInput = (input: FormInputLike): FieldErrors => {
  const errors: FieldErrors = {};
  const title = input.title.trim();
  if (!title) {
    errors.title = 'Form title is required';
  } else if (title.length > LIMITS.formTitleMax) {
    errors.title = `Up to ${LIMITS.formTitleMax} characters`;
  }

  if ((input.description ?? '').trim().length > LIMITS.formDescriptionMax) {
    errors.description = `Up to ${LIMITS.formDescriptionMax} characters`;
  }

  const questions = input.questions ?? [];
  if (questions.length === 0) {
    errors.questions = 'Add at least one question';
  } else if (questions.length > LIMITS.questionsMax) {
    errors.questions = `No more than ${LIMITS.questionsMax} questions`;
  }
  questions.forEach((question, index) => validateQuestion(question, index, errors));

  return errors;
};
