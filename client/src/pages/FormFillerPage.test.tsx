import { QuestionType } from '@forms/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockGraphql } from '../test/mockGraphql';
import { renderApp } from '../test/renderApp';

const form = {
  id: 'f1',
  title: 'Survey',
  description: 'Tell us about you',
  responseCount: 0,
  createdAt: '2026-01-01T10:00:00.000Z',
  questions: [
    { id: 'q1', type: QuestionType.Text, title: 'Name', required: true, options: [] },
    {
      id: 'q2',
      type: QuestionType.MultipleChoice,
      title: 'Color',
      required: false,
      options: [
        { id: 'o1', label: 'Red' },
        { id: 'o2', label: 'Blue' },
      ],
    },
    {
      id: 'q3',
      type: QuestionType.Checkbox,
      title: 'Pets',
      required: false,
      options: [
        { id: 'o3', label: 'Cat' },
        { id: 'o4', label: 'Dog' },
      ],
    },
    { id: 'q4', type: QuestionType.Date, title: 'Birthday', required: false, options: [] },
  ],
};

describe('FormFillerPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates required answers, submits and shows success feedback', async () => {
    const user = userEvent.setup();
    const calls = mockGraphql(({ operationName }) =>
      operationName === 'SubmitResponse'
        ? { data: { submitResponse: { id: 'r1', formId: 'f1', submittedAt: form.createdAt } } }
        : { data: { form } },
    );
    renderApp('/forms/f1/fill');

    await screen.findByRole('heading', { name: 'Survey' });
    expect(screen.getByRole('radio', { name: 'Red' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Cat' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('This question is required')).toBeInTheDocument();
    expect(calls.some((call) => call.operationName === 'SubmitResponse')).toBe(false);

    await user.type(screen.getByRole('textbox', { name: /Name/ }), 'Ann');
    await user.click(screen.getByRole('radio', { name: 'Blue' }));
    await user.click(screen.getByRole('checkbox', { name: 'Cat' }));
    await user.click(screen.getByRole('checkbox', { name: 'Dog' }));
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Form submitted successfully. Thank you!')).toBeInTheDocument();
    expect(calls.find((call) => call.operationName === 'SubmitResponse')?.variables).toEqual({
      formId: 'f1',
      answers: [
        { questionId: 'q1', values: ['Ann'] },
        { questionId: 'q2', values: ['o2'] },
        { questionId: 'q3', values: ['o3', 'o4'] },
      ],
    });
  });

  it('shows the server error when submission fails', async () => {
    const user = userEvent.setup();
    mockGraphql(({ operationName }) =>
      operationName === 'SubmitResponse'
        ? {
            data: null,
            errors: [{ message: 'Form "f1" not found', extensions: { code: 'NOT_FOUND' } }],
          }
        : { data: { form } },
    );
    renderApp('/forms/f1/fill');

    await user.type(await screen.findByRole('textbox', { name: /Name/ }), 'Ann');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Form "f1" not found')).toBeInTheDocument();
  });

  it('renders a not-found state for an unknown form', async () => {
    mockGraphql(() => ({ data: { form: null } }));
    renderApp('/forms/missing/fill');
    expect(await screen.findByRole('heading', { name: 'Form not found' })).toBeInTheDocument();
  });
});
