import { ErrorCode, QuestionType } from '@forms/shared';
import type { Form, QuestionInput, Response } from '@forms/shared';
import type { ExecutionResult } from 'graphql';
import { beforeEach, describe, expect, it } from 'vitest';
import { GRAPHQL_ENDPOINT, createApp } from './app';
import type { App } from './app';

type Variables = Record<string, unknown>;

const execute = async <TData>(
  app: App,
  query: string,
  variables?: Variables,
): Promise<ExecutionResult<TData>> => {
  const response = await app.fetch(`http://localhost${GRAPHQL_ENDPOINT}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return (await response.json()) as ExecutionResult<TData>;
};

const FORM_FIELDS = /* GraphQL */ `
  fragment FormFields on Form {
    id
    title
    description
    responseCount
    createdAt
    questions {
      id
      type
      title
      required
      options {
        id
        label
      }
    }
  }
`;

const CREATE_FORM = /* GraphQL */ `
  ${FORM_FIELDS}
  mutation CreateForm($title: String!, $description: String, $questions: [QuestionInput!]) {
    createForm(title: $title, description: $description, questions: $questions) {
      ...FormFields
    }
  }
`;

const SUBMIT_RESPONSE = /* GraphQL */ `
  mutation SubmitResponse($formId: ID!, $answers: [AnswerInput!]!) {
    submitResponse(formId: $formId, answers: $answers) {
      id
      formId
      submittedAt
      answers {
        questionId
        values
        question {
          title
        }
      }
    }
  }
`;

const questions: QuestionInput[] = [
  { type: QuestionType.Text, title: 'Name', required: true },
  { type: QuestionType.MultipleChoice, title: 'Color', options: ['Red', 'Blue'] },
  { type: QuestionType.Checkbox, title: 'Pets', options: ['Cat', 'Dog'] },
  { type: QuestionType.Date, title: 'Birthday' },
];

let counter = 0;
const createTestApp = (): App =>
  createApp({
    logging: false,
    createId: () => `id-${++counter}`,
    clock: () => new Date('2026-01-01T10:00:00.000Z'),
  });

const createForm = async (app: App): Promise<Form> => {
  const result = await execute<{ createForm: Form }>(app, CREATE_FORM, {
    title: '  Survey  ',
    description: 'About you',
    questions,
  });
  if (!result.data) throw new Error(JSON.stringify(result.errors));
  return result.data.createForm;
};

describe('GraphQL API', () => {
  let app: App;

  beforeEach(() => {
    counter = 0;
    app = createTestApp();
  });

  describe('createForm', () => {
    it('creates a form with trimmed values and generated ids', async () => {
      const form = await createForm(app);

      expect(form).toMatchObject({
        title: 'Survey',
        description: 'About you',
        responseCount: 0,
        createdAt: '2026-01-01T10:00:00.000Z',
      });
      expect(form.questions.map((question) => question.type)).toEqual([
        QuestionType.Text,
        QuestionType.MultipleChoice,
        QuestionType.Checkbox,
        QuestionType.Date,
      ]);
      expect(form.questions[0]?.options).toEqual([]);
      expect(form.questions[1]?.options.map((option) => option.label)).toEqual(['Red', 'Blue']);
      expect(form.questions[3]?.required).toBe(false);
    });

    it('rejects an invalid form with field errors', async () => {
      const result = await execute(app, CREATE_FORM, {
        title: ' ',
        questions: [{ type: QuestionType.Checkbox, title: 'Pick', options: [] }],
      });

      expect(result.data).toBeNull();
      expect(result.errors?.[0]?.extensions).toEqual({
        code: ErrorCode.BadUserInput,
        fieldErrors: {
          title: 'Form title is required',
          'questions.0.options': 'Add at least one option',
        },
      });
    });
  });

  describe('queries', () => {
    it('lists forms newest first and fetches one by id', async () => {
      const first = await createForm(app);
      const second = await createForm(app);

      const list = await execute<{ forms: Pick<Form, 'id'>[] }>(app, '{ forms { id } }');
      expect(list.data?.forms.map(({ id }) => id)).toEqual([second.id, first.id]);

      const single = await execute<{ form: Pick<Form, 'id' | 'title'> | null }>(
        app,
        'query ($id: ID!) { form(id: $id) { id title } }',
        { id: first.id },
      );
      expect(single.data?.form).toEqual({ id: first.id, title: 'Survey' });
    });

    it('returns null for an unknown form', async () => {
      const result = await execute<{ form: null }>(app, '{ form(id: "missing") { id } }');
      expect(result.errors).toBeUndefined();
      expect(result.data?.form).toBeNull();
    });

    it('fails with NOT_FOUND when listing responses of an unknown form', async () => {
      const result = await execute(app, '{ responses(formId: "missing") { id } }');
      expect(result.errors?.[0]?.extensions?.code).toBe(ErrorCode.NotFound);
    });
  });

  describe('submitResponse', () => {
    it('stores normalized answers in question order and links them to questions', async () => {
      const form = await createForm(app);
      const [name, color, pets, birthday] = form.questions;
      if (!name || !color || !pets || !birthday) throw new Error('questions missing');

      const result = await execute<{ submitResponse: Response }>(app, SUBMIT_RESPONSE, {
        formId: form.id,
        answers: [
          { questionId: pets.id, values: pets.options.map(({ id }) => id) },
          { questionId: name.id, values: ['  Ann '] },
          { questionId: birthday.id, values: [''] },
        ],
      });

      expect(result.errors).toBeUndefined();
      expect(result.data?.submitResponse.answers).toEqual([
        { questionId: name.id, values: ['Ann'], question: { title: 'Name' } },
        {
          questionId: pets.id,
          values: pets.options.map(({ id }) => id),
          question: { title: 'Pets' },
        },
      ]);

      const responses = await execute<{ responses: Pick<Response, 'id'>[] }>(
        app,
        'query ($formId: ID!) { responses(formId: $formId) { id } }',
        { formId: form.id },
      );
      expect(responses.data?.responses).toHaveLength(1);

      const counted = await execute<{ form: Pick<Form, 'responseCount'> }>(
        app,
        'query ($id: ID!) { form(id: $id) { responseCount } }',
        { id: form.id },
      );
      expect(counted.data?.form.responseCount).toBe(1);
    });

    it('rejects missing required answers and foreign option ids', async () => {
      const form = await createForm(app);
      const color = form.questions[1];
      if (!color) throw new Error('question missing');

      const result = await execute(app, SUBMIT_RESPONSE, {
        formId: form.id,
        answers: [{ questionId: color.id, values: ['not-an-option'] }],
      });

      expect(result.errors?.[0]?.extensions).toEqual({
        code: ErrorCode.BadUserInput,
        fieldErrors: {
          [form.questions[0]?.id ?? '']: 'This question is required',
          [color.id]: 'Unknown option selected',
        },
      });
    });

    it('fails with NOT_FOUND for an unknown form', async () => {
      const result = await execute(app, SUBMIT_RESPONSE, { formId: 'missing', answers: [] });
      expect(result.errors?.[0]?.extensions?.code).toBe(ErrorCode.NotFound);
    });
  });

  it('seeds demo data when asked', async () => {
    const seeded = createApp({ seed: true, logging: false });
    const result = await execute<{ forms: Pick<Form, 'title' | 'responseCount'>[] }>(
      seeded,
      '{ forms { title responseCount } }',
    );
    expect(result.data?.forms).toEqual([{ title: 'Team offsite survey', responseCount: 2 }]);
  });
});
