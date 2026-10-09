import type { PageProps } from '@webjsdev/core';
import { enterprisePage } from '#modules/enterprise/ui.ts';
import type { InquiryState } from '#modules/enterprise/ui.ts';

export const metadata = {
  title: 'Zapstore for organizations',
  description: 'A curated, signed, verifiable app catalog for your users, under your brand, on your infrastructure.',
};

export default function Enterprise({ searchParams, actionData }: PageProps<'/enterprise'>) {
  return enterprisePage(inquiryState(searchParams.sent, actionData));
}

function inquiryState(sent: string | string[] | undefined, actionData: unknown): InquiryState {
  const failure = actionData && typeof actionData === 'object' ? actionData as Record<string, unknown> : {};
  const values = recordOf(failure.values);
  const fieldErrors = recordOf(failure.fieldErrors);
  return {
    sent: (Array.isArray(sent) ? sent[0] : sent) === '1',
    error: typeof failure.error === 'string' ? failure.error : '',
    fieldErrors,
    values,
  };
}

function recordOf(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') out[key] = item;
  }
  return out;
}
