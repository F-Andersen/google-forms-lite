import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '../app/store';
import { flushRequests, mockGraphql, operationNames } from '../test/mockGraphql';
import type { GraphqlBody, GraphqlCall } from '../test/mockGraphql';
import { formsApi } from './formsApi';

const summary = {
  id: 'f1',
  title: 'Survey',
  description: null,
  responseCount: 0,
  createdAt: '2026-01-01T10:00:00.000Z',
};
const form = { id: 'f1', title: 'Survey', description: null, questions: [] };

const notFound = { message: 'Form "f1" not found', extensions: { code: 'NOT_FOUND' } };

const respond = (mutation: GraphqlBody) => (call: GraphqlCall) => {
  switch (call.operationName) {
    case 'Forms':
      return { data: { forms: [summary] } };
    case 'Form':
      return { data: { form } };
    case 'FormResponses':
      return { data: { responses: [] } };
    default:
      return mutation;
  }
};

/** A store with the list, the form and its responses loaded and subscribed, as on real pages. */
const setup = async (mutation: GraphqlBody) => {
  const calls = mockGraphql(respond(mutation));
  const store = makeStore();
  await Promise.all([
    store.dispatch(formsApi.endpoints.Forms.initiate()),
    store.dispatch(formsApi.endpoints.Form.initiate({ id: 'f1' })),
    store.dispatch(formsApi.endpoints.FormResponses.initiate({ formId: 'f1' })),
  ]);
  calls.length = 0;
  return { store, calls };
};

describe('formsApi cache tags', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('refreshes the list and the responses, but not the form definition, after a response', async () => {
    const { store, calls } = await setup({
      data: { submitResponse: { id: 'r1', formId: 'f1', submittedAt: summary.createdAt } },
    });

    await store.dispatch(formsApi.endpoints.SubmitResponse.initiate({ formId: 'f1', answers: [] }));
    await flushRequests();

    expect(operationNames(calls).toSorted()).toEqual(['FormResponses', 'Forms', 'SubmitResponse']);
  });

  it('keeps cached data when a submission fails', async () => {
    const { store, calls } = await setup({ data: null, errors: [notFound] });

    await store.dispatch(formsApi.endpoints.SubmitResponse.initiate({ formId: 'f1', answers: [] }));
    await flushRequests();

    expect(operationNames(calls)).toEqual(['SubmitResponse']);
  });

  it('refreshes only the list after a created form, and nothing after a rejected one', async () => {
    const { store, calls } = await setup({ data: { createForm: { ...summary, id: 'f2' } } });
    await store.dispatch(formsApi.endpoints.CreateForm.initiate({ title: 'Survey' }));
    await flushRequests();
    expect(operationNames(calls)).toEqual(['CreateForm', 'Forms']);

    const rejected = await setup({
      data: null,
      errors: [{ message: 'Form is invalid', extensions: { code: 'BAD_USER_INPUT' } }],
    });
    await rejected.store.dispatch(formsApi.endpoints.CreateForm.initiate({ title: '' }));
    await flushRequests();
    expect(operationNames(rejected.calls)).toEqual(['CreateForm']);
  });
});
