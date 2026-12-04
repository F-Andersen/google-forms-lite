import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockGraphql } from '../test/mockGraphql';
import { renderApp } from '../test/renderApp';

const forms = [
  {
    id: 'f2',
    title: 'Offsite survey',
    description: 'Plan the trip',
    responseCount: 3,
    createdAt: '2026-01-02T10:00:00.000Z',
  },
  {
    id: 'f1',
    title: 'Feedback',
    description: null,
    responseCount: 1,
    createdAt: '2026-01-01T10:00:00.000Z',
  },
];

describe('HomePage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists forms with links to fill and responses pages', async () => {
    mockGraphql(() => ({ data: { forms } }));
    renderApp('/');

    const row = (await screen.findByText('Offsite survey')).closest('tr');
    if (!row) throw new Error('row not found');

    expect(within(row).getByText('Plan the trip')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'View form: Offsite survey' })).toHaveAttribute(
      'href',
      '/forms/f2/fill',
    );
    expect(
      within(row).getByRole('link', { name: 'View responses: Offsite survey' }),
    ).toHaveAttribute('href', '/forms/f2/responses');
    expect(screen.getByRole('link', { name: '+ Create new form' })).toHaveAttribute(
      'href',
      '/forms/new',
    );
    expect(screen.getByLabelText('Totals')).toHaveTextContent(/Forms\s*2\s*Responses\s*4/);
  });

  it('shows an empty state', async () => {
    mockGraphql(() => ({ data: { forms: [] } }));
    renderApp('/');
    expect(await screen.findByText('No forms yet')).toBeInTheDocument();
  });

  it('shows the server error and a retry button', async () => {
    mockGraphql(() => ({ errors: [{ message: 'Boom' }] }));
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Boom');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('shows response counts from other clients when the register is opened again', async () => {
    let current = forms;
    mockGraphql(() => ({ data: { forms: current } }));
    const { router } = renderApp('/');
    await screen.findByText('Offsite survey');
    expect(screen.getByLabelText('Totals')).toHaveTextContent(/Responses\s*4/);

    await act(() => router.navigate('/forms/new'));
    // Another client submits a response while the register is closed.
    current = forms.map((form) => (form.id === 'f1' ? { ...form, responseCount: 2 } : form));
    await act(() => router.navigate('/'));
    await waitFor(() => expect(screen.getByLabelText('Totals')).toHaveTextContent(/Responses\s*5/));
  });
});
