import { getErrorMessage } from '../../../api/apiError';
import { useFormsQuery } from '../../../api/formsApi';
import type { FormListItem } from '../../../api/formsApi';

const EMPTY: readonly FormListItem[] = [];

/** Forms list for the home page plus derived totals. */
export const useFormsOverview = () => {
  // Other clients add forms and responses: refresh the cached list whenever the register opens.
  const { data, error, isLoading, isFetching, refetch } = useFormsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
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
