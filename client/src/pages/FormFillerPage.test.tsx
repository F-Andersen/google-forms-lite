import { QuestionType } from '@forms/shared';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deferred, mockGraphql } from '../test/mockGraphql';
import type { GraphqlBody, GraphqlCall } from '../test/mockGraphql';
import { renderApp, settleMutations } from '../test/renderApp';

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

const otherForm = {
  ...form,
  id: 'f2',
  title: 'Other survey',
  questions: [
    { id: 'b1', type: QuestionType.Text, title: 'Comment', required: false, options: [] },
  ],
};

const submitted = {
  data: { submitResponse: { id: 'r1', formId: 'f1', submittedAt: form.createdAt } },
};

const requestedFormId = ({ variables }: GraphqlCall): unknown =>
  typeof variables === 'object' && variables !== null && 'id' in variables
    ? variables.id
    : undefined;

describe('FormFillerPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates required answers, submits and shows success feedback', async () => {
    const user = userEvent.setup();
    const calls = mockGraphql(({ operationName }) =>
      operationName === 'SubmitResponse' ? submitted : { data: { form } },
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
    expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('Ann');
    expect(screen.getByRole('textbox', { name: /Name/ })).toBeEnabled();
  });

  it('renders a not-found state for an unknown form', async () => {
    mockGraphql(() => ({ data: { form: null } }));
    renderApp('/forms/missing/fill');
    expect(await screen.findByRole('heading', { name: 'Form not found' })).toBeInTheDocument();
  });

  it('does not submit again when the page is reopened while a submission is in flight', async () => {
    const user = userEvent.setup();
    const response = deferred<GraphqlBody>();
    const calls = mockGraphql((call) => {
      if (call.operationName === 'SubmitResponse') return response.promise;
      if (call.operationName === 'Forms') return { data: { forms: [] } };
      return { data: { form: requestedFormId(call) === 'f2' ? otherForm : form } };
    });
    const { router, store } = renderApp('/forms/f1/fill');

    await user.type(await screen.findByRole('textbox', { name: /Name/ }), 'Ann');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await act(() => router.navigate('/'));
    await act(() => router.navigate('/forms/f2/fill'));
    await screen.findByRole('heading', { name: 'Other survey' });
    await act(() => router.navigate('/forms/f1/fill'));

    expect(await screen.findByRole('button', { name: 'Submitting…' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /Name/ })).toBeDisabled();
    fireEvent.submit(screen.getByRole('form', { name: 'Survey' }));
    expect(calls.filter((call) => call.operationName === 'SubmitResponse')).toHaveLength(1);

    await act(async () => {
      response.resolve(submitted);
      await settleMutations(store);
    });
    expect(screen.getByText('Form submitted successfully. Thank you!')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Submit another response' }));
    expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();
  });

  it('starts a fresh visit after a submitted response', async () => {
    const user = userEvent.setup();
    mockGraphql(({ operationName }) => {
      if (operationName === 'SubmitResponse') return submitted;
      if (operationName === 'Forms') return { data: { forms: [] } };
      return { data: { form } };
    });
    const { router } = renderApp('/forms/f1/fill');

    await user.type(await screen.findByRole('textbox', { name: /Name/ }), 'Ann');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Form submitted successfully. Thank you!')).toBeInTheDocument();

    await act(() => router.navigate('/'));
    await act(() => router.navigate('/forms/f1/fill'));
    expect(await screen.findByRole('textbox', { name: /Name/ })).toHaveValue('');
    expect(screen.queryByText('Form submitted successfully. Thank you!')).not.toBeInTheDocument();
  });

  it('shows server field errors until the rejected answer changes', async () => {
    const user = userEvent.setup();
    mockGraphql(({ operationName }) =>
      operationName === 'SubmitResponse'
        ? {
            data: null,
            errors: [
              {
                message: 'Response is invalid',
                extensions: { code: 'BAD_USER_INPUT', fieldErrors: { q1: 'Name is taken' } },
              },
            ],
          }
        : { data: { form } },
    );
    renderApp('/forms/f1/fill');

    const name = await screen.findByRole('textbox', { name: /Name/ });
    await user.type(name, 'Ann');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Response is invalid')).toBeInTheDocument();
    expect(screen.getByText('Name is taken')).toBeInTheDocument();
    await user.type(name, 'a');
    expect(screen.queryByText('Name is taken')).not.toBeInTheDocument();
  });

  it('keeps the answers of another form when an earlier submission completes', async () => {
    const user = userEvent.setup();
    const response = deferred<GraphqlBody>();
    mockGraphql((call) => {
      if (call.operationName === 'SubmitResponse') return response.promise;
      return { data: { form: requestedFormId(call) === 'f2' ? otherForm : form } };
    });
    const { router, store } = renderApp('/forms/f1/fill');

    await user.type(await screen.findByRole('textbox', { name: /Name/ }), 'Ann');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await act(() => router.navigate('/forms/f2/fill'));
    await user.type(await screen.findByRole('textbox', { name: /Comment/ }), 'Kept');

    await act(async () => {
      response.resolve(submitted);
      await settleMutations(store);
    });
    expect(screen.getByRole('textbox', { name: /Comment/ })).toHaveValue('Kept');
  });

  it('does not confirm a submission whose result is missing', async () => {
    const user = userEvent.setup();
    mockGraphql(({ operationName }) =>
      operationName === 'SubmitResponse' ? { data: {} } : { data: { form } },
    );
    renderApp('/forms/f1/fill');

    await user.type(await screen.findByRole('textbox', { name: /Name/ }), 'Ann');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Unexpected server response')).toBeInTheDocument();
    expect(screen.queryByText('Form submitted successfully. Thank you!')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('Ann');
  });
});
