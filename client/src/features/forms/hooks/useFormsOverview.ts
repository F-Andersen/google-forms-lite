import { getErrorMessage } from '../../../api/apiError';
import { useFormsQuery } from '../../../api/formsApi';
import type { FormListItem } from '../../../api/formsApi';

const EMPTY: readonly FormListItem[] = [];

/** Forms list for the home page plus derived totals. */
export const useFormsOverview = () => {
  const { data, error, isLoading, isFetching, refetch } = useFormsQuery();
  const forms = data?.forms ?? EMPTY;

  return {
    forms,
    totals: {
      forms: forms.length,
      responses: forms.reduce((sum, form) => sum + form.responseCount, 0),
    },
    isLoading,
    isRefreshing: isFetching && !isLoading,
    errorMessage: error ? getErrorMessage(error, 'Could not load forms') : null,
    retry: () => void refetch(),
  };
};
