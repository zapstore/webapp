import { assetsPage } from '#modules/brand/ui.ts';

export const revalidate = 300;

export const metadata = {
  title: 'Badge and logo — Zapstore',
  description: 'Download the Zapstore badge and logo for an app website, a GitHub README, or other material.',
};

export default function Assets() {
  return assetsPage();
}
