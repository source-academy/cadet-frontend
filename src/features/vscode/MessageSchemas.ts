import { z } from 'zod';

import type { MessageType } from './messages';

export const VscodeTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});

export function parseVscodeTokens(value: string) {
  try {
    return VscodeTokensSchema.safeParse(JSON.parse(value));
  } catch {
    return VscodeTokensSchema.safeParse(undefined);
  }
}

const location = z.enum(['assessment', 'playground']);
const question = {
  workspaceLocation: location,
  assessmentName: z.string(),
  questionId: z.number().int(),
  chapter: z.number().int(),
};

export const VscodeMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ExtensionPing'), frontendOrigin: z.string() }),
  z.object({
    type: z.literal('ExtensionPong'),
    token: z
      .string()
      .refine(value => parseVscodeTokens(value).success)
      .nullable(),
  }),
  z.object({ type: z.literal('IsVsc') }),
  z.object({
    type: z.literal('NewEditor'),
    ...question,
    prepend: z.string(),
    initialCode: z.string(),
    breakpoints: z.array(z.string()),
  }),
  z.object({ type: z.literal('Text'), workspaceLocation: location, code: z.string() }),
  z.object({ type: z.literal('EvalEditor'), workspaceLocation: location }),
  z.object({
    type: z.literal('NotifyAssessmentsOverview'),
    courseId: z.number().int(),
    assessmentOverviews: z.array(
      z.object({
        type: z.string(),
        closeAt: z.string(),
        id: z.number().int(),
        isPublished: z.boolean().optional(),
        title: z.string(),
      }),
    ),
  }),
  z.object({ type: z.literal('Navigate'), route: z.string() }),
  z.object({ type: z.literal('McqQuestion'), ...question, options: z.array(z.string()) }),
  z.object({
    type: z.literal('McqAnswer'),
    workspaceLocation: location,
    assessmentName: z.string(),
    questionId: z.number().int(),
    choice: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal('ResetEditor'),
    workspaceLocation: location,
    initialCode: z.string(),
  }),
  z.object({
    type: z.literal('AssessmentAnswer'),
    questionId: z.number().int(),
    answer: z.string(),
  }),
  z.object({ type: z.literal('LoginWithBrowser'), route: z.string() }),
  z.object({
    type: z.literal('SetEditorBreakpoints'),
    workspaceLocation: location,
    newBreakpoints: z.array(z.string()),
  }),
]) satisfies z.ZodType<MessageType>;
