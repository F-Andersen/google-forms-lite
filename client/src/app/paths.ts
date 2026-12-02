/** Route patterns and URL builders in one place, so links never drift from the router config. */
export const routes = {
  home: '/',
  newForm: '/forms/new',
  fillForm: '/forms/:id/fill',
  formResponses: '/forms/:id/responses',
} as const;

export const paths = {
  home: routes.home,
  newForm: routes.newForm,
  fillForm: (id: string) => `/forms/${encodeURIComponent(id)}/fill`,
  formResponses: (id: string) => `/forms/${encodeURIComponent(id)}/responses`,
} as const;
