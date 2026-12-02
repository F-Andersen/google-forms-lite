import { useParams } from 'react-router';

/** `:id` route param; the router only renders these pages when it is present. */
export const useFormIdParam = (): string => useParams<{ id: string }>().id ?? '';
