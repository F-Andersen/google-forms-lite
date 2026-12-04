import { QuestionType } from '@forms/shared';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockGraphql } from '../test/mockGraphql';
import { renderApp } from '../test/renderApp';

const form = {
  id: 'f1',
  title: 'Survey',
  description: null,
  responseCount: 2,
  createdAt: '2026-01-01T10:00:00.000Z',
  questions: [
    { id: 'q1', type: QuestionType.Text, title: 'Name', required: true, options: [] },
    {
      id: 'q2',
      type: QuestionType.MultipleChoice,
      title: 'Color',
      required: false,
      options: [
        { id: 'red', label: 'Red' },
        { id: 'blue', label: 'Blue' },
      ],
    },
  ],
};

const responses = [
  {
    id: 'r1',
    submittedAt: '2026-01-01T10:00:00.000Z',
    answers: [
      { questionId: 'q1', values: ['Ann'] },
      { questionId: 'q2', values: ['blue'] },
    ],
  },
  {
    id: 'r2',
    submittedAt: '2026-01-02T10:00:00.000Z',
    answers: [{ questionId: 'q1', values: ['Bob'] }],
  },
];

describe('FormResponsesPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows a summary and lets you page through individual responses', async () => {
    const user = userEvent.setup();
    mockGraphql(({ operationName }) =>
      operationName === 'FormResponses' ? { data: { responses } } : { data: { form } },
    );
    renderApp('/forms/f1/responses');

    expect(await screen.findByRole('heading', { name: 'Survey' })).toBeInTheDocument();
    expect(screen.getByText('Ann')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    const blueRow = screen.getByRole('cell', { name: 'Blue' }).closest('tr');
    if (!blueRow) throw new Error('row not found');
    const cellTexts = within(blueRow)
      .getAllByRole('cell')
      .map((cell) => cell.textContent);
    expect(cellTexts).toEqual(['Blue', '1', '50%']);

    await user.click(screen.getByRole('button', { name: 'Individual' }));
    expect(screen.getByText('01 / 02')).toBeInTheDocument();
    expect(screen.getByText(/Color/, { selector: 'dt' })).toBeInTheDocument();
    expect(screen.getByText('Blue', { selector: 'dd' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next response' }));
    expect(screen.getByText('02 / 02')).toBeInTheDocument();
    expect(screen.getByText('— no answer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next response' })).toBeDisabled();
  });

  it('shows an empty state without responses', async () => {
    mockGraphql(({ operationName }) =>
      operationName === 'FormResponses'
        ? { data: { responses: [] } }
        : { data: { form: { ...form, responseCount: 0 } } },
    );
    renderApp('/forms/f1/responses');
    expect(await screen.findByText('No responses yet')).toBeInTheDocument();
  });

  it('shows not found for an unknown form', async () => {
    mockGraphql(({ operationName }) =>
      operationName === 'FormResponses'
        ? {
            data: null,
            errors: [{ message: 'Form "x" not found', extensions: { code: 'NOT_FOUND' } }],
          }
        : { data: { form: null } },
    );
    renderApp('/forms/x/responses');
    expect(await screen.findByRole('heading', { name: 'Form not found' })).toBeInTheDocument();
  });

  it('shows responses submitted elsewhere when the page is opened again', async () => {
    let current = responses.slice(0, 1);
    mockGraphql(({ operationName }) => {
      if (operationName === 'FormResponses') return { data: { responses: current } };
      if (operationName === 'Forms') return { data: { forms: [] } };
      return { data: { form } };
    });
    const { router } = renderApp('/forms/f1/responses');
    expect(await screen.findByText('Ann')).toBeInTheDocument();

    await act(() => router.navigate('/'));
    // Another client submits a response while this page is closed.
    current = responses;
    await act(() => router.navigate('/forms/f1/responses'));
    expect(await screen.findByText('Bob')).toBeInTheDocument();
  });
});
