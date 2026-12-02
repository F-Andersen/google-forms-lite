/**
 * Single source of truth for the GraphQL contract.
 *
 * Kept as a `/* GraphQL *\/` template literal (not a .graphql file) so that
 *  - the server imports it as a plain module (works the same under tsx, tsup and vitest);
 *  - GraphQL Code Generator picks it up via its code-file loader and generates
 *    the shared TS types, server resolver signatures and client RTK Query endpoints.
 */
export const typeDefs = /* GraphQL */ `
  """
  ISO-8601 date-time string, e.g. 2026-01-31T12:00:00.000Z
  """
  scalar DateTime

  enum QuestionType {
    TEXT
    MULTIPLE_CHOICE
    CHECKBOX
    DATE
  }

  """
  A selectable option of a MULTIPLE_CHOICE / CHECKBOX question.
  Answers reference options by id, so renaming a label never breaks stored answers.
  """
  type Option {
    id: ID!
    label: String!
  }

  type Question {
    id: ID!
    type: QuestionType!
    title: String!
    required: Boolean!
    "Empty for TEXT and DATE questions."
    options: [Option!]!
  }

  type Form {
    id: ID!
    title: String!
    description: String
    "Questions in display order."
    questions: [Question!]!
    responseCount: Int!
    createdAt: DateTime!
  }

  """
  Answer to a single question. The value shape depends on the question type:
  TEXT - one free-text value; DATE - one YYYY-MM-DD value;
  MULTIPLE_CHOICE - one option id; CHECKBOX - zero or more option ids.
  """
  type Answer {
    questionId: ID!
    "The question this answer belongs to."
    question: Question!
    values: [String!]!
  }

  type Response {
    id: ID!
    formId: ID!
    answers: [Answer!]!
    submittedAt: DateTime!
  }

  input QuestionInput {
    type: QuestionType!
    title: String!
    required: Boolean = false
    "Option labels; required for MULTIPLE_CHOICE / CHECKBOX, must be omitted otherwise."
    options: [String!]
  }

  input AnswerInput {
    questionId: ID!
    values: [String!]!
  }

  type Query {
    "All forms, newest first."
    forms: [Form!]!
    form(id: ID!): Form
    "All responses of a form, oldest first. Fails with NOT_FOUND for an unknown form."
    responses(formId: ID!): [Response!]!
  }

  type Mutation {
    "Fails with BAD_USER_INPUT (extensions.fieldErrors) when the form is invalid."
    createForm(title: String!, description: String, questions: [QuestionInput!]): Form!
    "Fails with NOT_FOUND for an unknown form and BAD_USER_INPUT for invalid answers."
    submitResponse(formId: ID!, answers: [AnswerInput!]!): Response!
  }
`;
