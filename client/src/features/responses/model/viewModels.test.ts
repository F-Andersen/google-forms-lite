import { QuestionType } from '@forms/shared';
import { describe, expect, it } from 'vitest';
import type { FormQuestion, FormResponse } from '../../../api/formsApi';
import {
  REMOVED_OPTION_LABEL,
  buildQuestionSummaries,
  buildResponseView,
  formatAnswerValues,
} from './viewModels';

const name: FormQuestion = {
  id: 'q1',
  type: QuestionType.Text,
  title: 'Name',
  required: true,
  options: [],
};
const pets: FormQuestion = {
  id: 'q2',
  type: QuestionType.Checkbox,
  title: 'Pets',
  required: false,
  options: [
    { id: 'cat', label: 'Cat' },
    { id: 'dog', label: 'Dog' },
  ],
};
const birthday: FormQuestion = {
  id: 'q3',
  type: QuestionType.Date,
  title: 'Birthday',
  required: false,
  options: [],
};
const questions = [name, pets, birthday];

const responses: FormResponse[] = [
  {
    id: 'r1',
    submittedAt: '2026-01-01T10:00:00.000Z',
    answers: [
      { questionId: 'q1', values: ['Ann'] },
      { questionId: 'q2', values: ['cat', 'dog'] },
      { questionId: 'q3', values: ['2026-02-14'] },
    ],
  },
  {
    id: 'r2',
    submittedAt: '2026-01-02T10:00:00.000Z',
    answers: [
      { questionId: 'q1', values: ['Bob'] },
      { questionId: 'q2', values: ['cat'] },
    ],
  },
];

describe('formatAnswerValues', () => {
  it('maps option ids to labels and formats dates', () => {
    expect(formatAnswerValues(pets, ['dog', 'gone'])).toEqual(['Dog', REMOVED_OPTION_LABEL]);
    expect(formatAnswerValues(birthday, ['2026-02-14'])).toEqual(['14 Feb 2026']);
    expect(formatAnswerValues(name, ['Ann'])).toEqual(['Ann']);
  });
});

describe('buildResponseView', () => {
  it('lists every question in form order, including skipped ones', () => {
    const second = responses[1];
    if (!second) throw new Error('fixture missing');
    expect(buildResponseView(questions, second).answers).toEqual([
      { question: name, values: ['Bob'] },
      { question: pets, values: ['Cat'] },
      { question: birthday, values: [] },
    ]);
  });
});

describe('buildQuestionSummaries', () => {
  it('tallies choices and collects free-form values', () => {
    const [nameSummary, petsSummary, dateSummary] = buildQuestionSummaries(questions, responses);

    expect(nameSummary).toMatchObject({ kind: 'values', answeredCount: 2, values: ['Ann', 'Bob'] });
    expect(petsSummary).toMatchObject({
      kind: 'choice',
      answeredCount: 2,
      options: [
        { id: 'cat', count: 2, share: 1 },
        { id: 'dog', count: 1, share: 0.5 },
      ],
    });
    expect(dateSummary).toMatchObject({
      kind: 'values',
      answeredCount: 1,
      values: ['14 Feb 2026'],
    });
  });
});
