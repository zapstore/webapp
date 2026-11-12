'use server';

const FORMSPREE = 'https://formspree.io/f/mqearype';
const BUDGETS = new Set(['<25k', '25k-100k', '100k-500k', '500k+', 'unsure']);

export interface Inquiry {
  name: string;
  company: string;
  email: string;
  role: string;
  website: string;
  message: string;
  budget: string;
  referral: string;
  channel: string;
  channelHandle: string;
}

type InquiryInput = Inquiry | { honeypot: true };

export const validate = (input: unknown) => {
  const fd = input instanceof FormData ? input : null;
  if (!fd) return { success: false as const, error: 'Send the form again.' };
  if (String(fd.get('_gotcha') ?? '').trim()) {
    return { success: true as const, data: { honeypot: true } satisfies InquiryInput };
  }

  const data: Inquiry = {
    name: field(fd, 'name'),
    company: field(fd, 'company'),
    email: field(fd, 'email'),
    role: field(fd, 'role'),
    website: field(fd, 'website'),
    message: field(fd, 'message'),
    budget: field(fd, 'budget'),
    referral: field(fd, 'referral'),
    channel: field(fd, 'channel') === 'signal' ? 'signal' : 'email',
    channelHandle: field(fd, 'channelHandle'),
  };
  const fieldErrors: Record<string, string> = {};
  if (!data.name) fieldErrors.name = 'Add your name.';
  if (!data.company) fieldErrors.company = 'Add your organization.';
  if (!data.email.includes('@')) fieldErrors.email = 'Enter a work email.';
  if (!/^https?:\/\/\S+$/.test(data.website)) fieldErrors.website = 'Enter your company website.';
  if (data.message.length < 10) fieldErrors.message = 'Tell us a bit more about your users.';
  if (!BUDGETS.has(data.budget)) fieldErrors.budget = 'Pick a budget range.';
  if (data.channel === 'signal' && !data.channelHandle) fieldErrors.channelHandle = 'Add a Signal username or phone.';
  if (Object.keys(fieldErrors).length) return { success: false as const, fieldErrors, values: data };
  return { success: true as const, data: data satisfies InquiryInput };
};

export async function inquire(input: InquiryInput) {
  if ('honeypot' in input) return { success: true as const, redirect: '/enterprise?sent=1' };

  const res = await fetch(FORMSPREE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      ...input,
      _replyto: input.email,
      _subject: `[Business] ${input.company} — ${input.name}`,
    }),
  });
  if (!res.ok) return { success: false as const, error: 'Could not send that. Try again in a moment.', values: input };
  return { success: true as const, redirect: '/enterprise?sent=1' };
}

function field(fd: FormData, name: string): string {
  return String(fd.get(name) ?? '').trim();
}
