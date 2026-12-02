/**
 * Field-level validation errors keyed by a stable path:
 *  - form:    "title", "description", "questions", "questions.<i>.title",
 *             "questions.<i>.options", "questions.<i>.options.<j>"
 *  - answers: "<questionId>", or "answers" for problems not tied to a single question.
 */
export type FieldErrors = Record<string, string>;

export const hasErrors = (errors: FieldErrors): boolean => Object.keys(errors).length > 0;
