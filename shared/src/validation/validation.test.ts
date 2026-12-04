import { describe, expect, it } from 'vitest';
import { QuestionType } from '../generated/graphql';
import type { ValidatableQuestion } from './answers';
import { normalizeAnswerValues, validateAnswers } from './answers';
import { isIsoDate } from './date';
import { validateFormInput } from './form';

describe('isIsoDate', () => {
  it.each([
    ['2026-01-31', true],
    ['2024-02-29', true],
    ['0001-01-01', true],
    ['0096-02-29', true],
    ['0099-01-01', true],
    ['0099-02-29', false],
    ['0000-01-01', false],
    ['2026-02-29', false],
    ['2026-13-01', false],
    ['31.01.2026', false],
    ['', false],
  ])('%s -> %s', (value, expected) => {
    expect(isIsoDate(value)).toBe(expected);
  });
});

describe('validateFormInput', () => {
  it('accepts a valid form', () => {
    expect(
      validateFormInput({
        title: 'Survey',
        questions: [
          { type: QuestionType.Text, title: 'Name', required: true },
          { type: QuestionType.Checkbox, title: 'Pets', options: ['Cat', 'Dog'] },
        ],
      }),
    ).toEqual({});
  });

  it('requires a title and at least one question', () => {
    expect(validateFormInput({ title: '   ', questions: [] })).toEqual({
      title: 'Form title is required',
      questions: 'Add at least one question',
    });
  });

  it('reports question-level problems by index path', () => {
    const errors = validateFormInput({
      title: 'Survey',
      questions: [
        { type: QuestionType.MultipleChoice, title: '', options: [] },
        { type: QuestionType.Checkbox, title: 'Pick', options: ['A', ' a ', ''] },
        { type: QuestionType.Date, title: 'When', options: ['x'] },
      ],
    });
    expect(errors).toEqual({
      'questions.0.title': 'Question title is required',
      'questions.0.options': 'Add at least one option',
      'questions.1.options.1': 'Duplicate option',
      'questions.1.options.2': 'Option cannot be empty',
      'questions.2.options': 'Options are only allowed for choice questions',
    });
  });
});

describe('validateAnswers', () => {
  const questions: ValidatableQuestion[] = [
    { id: 'q1', type: QuestionType.Text, required: true, options: [] },
    {
      id: 'q2',
      type: QuestionType.MultipleChoice,
      required: false,
      options: [{ id: 'a' }, { id: 'b' }],
    },
    { id: 'q3', type: QuestionType.Checkbox, required: false, options: [{ id: 'x' }, { id: 'y' }] },
    { id: 'q4', type: QuestionType.Date, required: false, options: [] },
  ];

  it('accepts valid answers and skipped optional questions', () => {
    expect(
      validateAnswers(questions, [
        { questionId: 'q1', values: ['Hello'] },
        { questionId: 'q3', values: ['x', 'y'] },
      ]),
    ).toEqual({});
  });

  it('flags required, wrong-shape and unknown answers', () => {
    expect(
      validateAnswers(questions, [
        { questionId: 'q2', values: ['a', 'b'] },
        { questionId: 'q3', values: ['z'] },
        { questionId: 'q4', values: ['2026-02-30'] },
        { questionId: 'nope', values: ['?'] },
      ]),
    ).toEqual({
      q1: 'This question is required',
      q2: 'Select only one option',
      q3: 'Unknown option selected',
      q4: 'Enter a valid date',
      answers: 'Unknown question: nope',
    });
  });
});

describe('normalizeAnswerValues', () => {
  it('trims, drops blanks and duplicates', () => {
    expect(normalizeAnswerValues([' a ', '', 'a', 'b'])).toEqual(['a', 'b']);
  });
});
