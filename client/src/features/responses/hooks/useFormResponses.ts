import { useEffect, useMemo } from 'react';
import { getErrorMessage, isNotFoundError } from '../../../api/apiError';
import { useFormQuery, useFormResponsesQuery } from '../../../api/formsApi';
import type { FormQuestion, FormResponse } from '../../../api/formsApi';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { ResponsesViewMode } from '../model/responsesViewSlice';
import { responsesViewActions, responsesViewSlice } from '../model/responsesViewSlice';
import { buildQuestionSummaries, buildResponseView } from '../model/viewModels';

const NO_QUESTIONS: readonly FormQuestion[] = [];
const NO_RESPONSES: readonly FormResponse[] = [];

/**
 * Loads the form (for questions) and its responses, then joins them into view models.
 * Answers are linked to questions on the client: the form is fetched once anyway,
 * so repeating every question inside every answer would only inflate the payload.
 */
export const useFormResponses = (formId: string) => {
  const dispatch = useAppDispatch();
  const formQuery = useFormQuery({ id: formId });
  // Other clients add responses: show the cached list at once, but refresh it whenever the page opens.
  const responsesQuery = useFormResponsesQuery(
    { formId },
    { refetchOnMountOrArgChange: true, refetchOnFocus: true },
  );
  const { mode, selectedIndex } = useAppSelector(responsesViewSlice.selectors.selectResponsesView);

  useEffect(() => {
    dispatch(responsesViewActions.viewOpened(formId));
  }, [dispatch, formId]);

  const form = formQuery.data?.form ?? null;
  const questions = form?.questions ?? NO_QUESTIONS;
  const responses = responsesQuery.data?.responses ?? NO_RESPONSES;

  const summaries = useMemo(
    () => buildQuestionSummaries(questions, responses),
    [questions, responses],
  );

  const total = responses.length;
  const index = Math.min(selectedIndex, Math.max(total - 1, 0));
  const currentResponse = responses[index];
  const current = useMemo(
    () => (currentResponse ? buildResponseView(questions, currentResponse) : null),
    [questions, currentResponse],
  );

  const error = formQuery.error ?? responsesQuery.error;

  return {
    form,
    total,
    summaries,
    current,
    lastSubmittedAt: responses.at(-1)?.submittedAt ?? null,

    mode,
    setMode: (next: ResponsesViewMode) => dispatch(responsesViewActions.modeChanged(next)),
    pager: {
      index,
      total,
      canPrev: index > 0,
      canNext: index < total - 1,
      prev: () => dispatch(responsesViewActions.responseSelected(index - 1)),
      next: () => dispatch(responsesViewActions.responseSelected(index + 1)),
    },

    isLoading: formQuery.isLoading || responsesQuery.isLoading,
    isRefreshing: responsesQuery.isFetching && !responsesQuery.isLoading,
    isNotFound: (formQuery.isSuccess && !form) || isNotFoundError(error),
    errorMessage: error ? getErrorMessage(error, 'Could not load responses') : null,
    retry: () => {
      void formQuery.refetch();
      void responsesQuery.refetch();
    },
  };
};

export type PagerModel = ReturnType<typeof useFormResponses>['pager'];
