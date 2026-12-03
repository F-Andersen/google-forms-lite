import type { Resolvers } from '../generated/resolvers';
import { DateTimeScalar } from './scalars';

/** Thin resolvers: argument plumbing only, all logic lives in services. */
export const resolvers: Resolvers = {
  DateTime: DateTimeScalar,

  Query: {
    forms: (_parent, _args, { forms }) => forms.list(),
    form: (_parent, { id }, { forms }) => forms.findById(id),
    responses: (_parent, { formId }, { responses }) => responses.listByForm(formId),
  },

  Mutation: {
    createForm: (_parent, args, { forms }) => forms.create(args),
    submitResponse: (_parent, args, { responses }) => responses.submit(args),
  },

  Form: {
    responseCount: ({ id }, _args, { responses }) => responses.countByForm(id),
  },

  Response: {
    answers: ({ formId, answers }) => answers.map((answer) => ({ ...answer, formId })),
  },

  Answer: {
    question: ({ formId, questionId }, _args, { forms }) => forms.getQuestion(formId, questionId),
  },
};
