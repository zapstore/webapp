/** A known host that reads short, with its logo under `/public/forges/`. */
export interface Forge {
  title: string;
  logo: string;
  hosts: string[];
}

export const FORGES: Forge[] = [
  { title: 'GitHub', logo: '/public/forges/github.png', hosts: ['github.com'] },
  { title: 'GitLab', logo: '/public/forges/gitlab.png', hosts: ['gitlab.com'] },
  { title: 'Codeberg', logo: '/public/forges/codeberg.svg', hosts: ['codeberg.org'] },
  { title: 'F-Droid', logo: '/public/forges/fdroid.png', hosts: ['fdroid.org', 'f-droid.org'] },
];

/** What a line says about an address: the forge when it is on a known one, and the text to show. */
export interface InstallSource {
  forge: Forge | null;
  label: string;
}

/**
 * Short names, as the Android app gives them. GitHub, GitLab and Codeberg: `owner/repo`. F-Droid: the app id from
 * the file name (`app.comaps.fdroid_25080802.apk` is `app.comaps.fdroid`) or its `packages` page. Any other
 * address, or a known host with no repository or app in it, is its host.
 */
export function installSource(url: string): InstallSource {
  const parsed = URL.parse(url.trim());
  const host = parsed?.hostname.toLowerCase().replace(/^www\./, '') ?? '';
  const forge = FORGES.find((f) => f.hosts.includes(host)) ?? null;
  const segments = (parsed?.pathname ?? '').split('/').filter(Boolean);
  let short = '';
  if (forge?.title === 'F-Droid') {
    const repo = segments.indexOf('repo');
    const packages = segments.indexOf('packages');
    if (repo !== -1 && repo + 1 < segments.length) short = segments[repo + 1].split('_')[0].replace(/\.apk$/, '');
    else if (packages !== -1 && packages + 1 < segments.length) short = segments[packages + 1];
  } else if (forge && segments.length >= 2) {
    short = `${segments[0]}/${segments[1]}`;
  }
  if (forge && short) return { forge, label: short };
  return { forge: null, label: host || url.trim() };
}
