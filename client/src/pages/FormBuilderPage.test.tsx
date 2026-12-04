import { QuestionType } from '@forms/shared';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deferred, mockGraphql } from '../test/mockGraphql';
import type { GraphqlBody } from '../test/mockGraphql';
import { renderApp, settleMutations } from '../test/renderApp';

const created = {
  data: {
    createForm: {
      id: 'f1',
      title: 'Survey',
      description: null,
      responseCount: 0,
      createdAt: '2026-01-01T10:00:00.000Z',
    },
  },
};

const fillDraft = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByRole('textbox', { name: /Form title/ }), 'Survey');
  await user.click(screen.getByRole('button', { name: '+ Text' }));
  await user.type(screen.getByRole('textbox', { name: /^Question/ }), 'Name');
};

describe('FormBuilderPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates the draft, saves it and resets the builder', async () => {
    const user = userEvent.setup();
    const calls = mockGraphql(() => created);
    renderApp('/forms/new');

    await user.click(screen.getByRole('button', { name: 'Save form' }));
    expect(await screen.findByText('Form title is required')).toBeInTheDocument();
    expect(screen.getByText('Add at least one question')).toBeInTheDocument();
    expect(calls).toHaveLength(0);

    await fillDraft(user);
    await user.click(screen.getByRole('button', { name: 'Save form' }));

    expect(await screen.findByText(/was created and is ready/)).toBeInTheDocument();
    expect(calls.map((call) => call.variables)).toEqual([
      {
        title: 'Survey',
        description: null,
        questions: [{ type: QuestionType.Text, title: 'Name', required: false }],
      },
    ]);

    await user.click(screen.getByRole('button', { name: 'Create another' }));
    expect(screen.getByRole('textbox', { name: /Form title/ })).toHaveValue('');
    expect(screen.getByText('No questions yet')).toBeInTheDocument();
  });

  it('does not save again when the builder is reopened while saving', async () => {
    const user = userEvent.setup();
    const response = deferred<GraphqlBody>();
    const calls = mockGraphql(({ operationName }) =>
      operationName === 'CreateForm' ? response.promise : { data: { forms: [] } },
    );
    const { router, store } = renderApp('/forms/new');

    await fillDraft(user);
    await user.click(screen.getByRole('button', { name: 'Save form' }));
    await act(() => router.navigate('/'));
    await act(() => router.navigate('/forms/new'));

    expect(await screen.findByRole('button', { name: 'Saving…' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /Form title/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: '+ Text' })).toBeDisabled();
    fireEvent.submit(screen.getByRole('form', { name: 'Form builder' }));
    expect(calls.filter((call) => call.operationName === 'CreateForm')).toHaveLength(1);

    await act(async () => {
      response.resolve(created);
      await settleMutations(store);
    });
    expect(screen.getByRole('textbox', { name: /Form title/ })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Save form' })).toBeEnabled();
  });
});
