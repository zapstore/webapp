// steroid writes one line per stage into artifacts.db's quality_note
// (its internal/catalog/report.go noteLines). A `fail` or `degraded` line
// names the stage and what it said; a `plan` or `ok` line is the context
// around them. This splits the two apart so a table can show the reason
// without the reader parsing text.
//
// A note written before steroid prefixed its lines is bare `stage: reason`
// with no plan or ok context. Those lines are read too, and take their kind
// from the run's own quality, because that is the only thing left that says
// whether the stage fell back or gave up.

import type { AdminAppRow } from '../types.ts';

/** A stage that failed outright, or finished on a fallback. */
export interface EnrichIssue {
  kind: 'fail' | 'degraded';
  /** The stage that broke: clone, apk, scan, icon, about, security, vector. */
  stage: string;
  /** What the stage said. Empty when the line carried no reason. */
  detail: string;
}

function lines(note: string): string[] {
  return note.split('\n').map((line) => line.trim()).filter(Boolean);
}

function isContext(line: string): boolean {
  return line.startsWith('plan ') || line === 'ok' || line.startsWith('ok ');
}

/**
 * The degraded and fail lines, worst first. A detail keeps every colon after
 * the stage's own, because a git or HTTP error is mostly colons and cutting
 * it at the wrong one loses the message.
 */
export function issuesOf(note: string, quality: AdminAppRow['quality'] = ''): EnrichIssue[] {
  const bare: EnrichIssue['kind'] = quality === 'degraded' ? 'degraded' : 'fail';
  const out: EnrichIssue[] = [];
  for (const line of lines(note)) {
    let kind: EnrichIssue['kind'];
    let rest: string;
    if (line.startsWith('fail ')) {
      kind = 'fail';
      rest = line.slice(5);
    } else if (line.startsWith('degraded ')) {
      kind = 'degraded';
      rest = line.slice(9);
    } else if (isContext(line)) {
      continue;
    } else {
      kind = bare;
      rest = line;
    }
    rest = rest.trim();
    const colon = rest.indexOf(':');
    const stage = colon < 0 ? rest : rest.slice(0, colon).trim();
    const detail = colon < 0 ? '' : rest.slice(colon + 1).trim();
    if (stage) out.push({ kind, stage, detail });
  }
  return out.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'fail' ? -1 : 1));
}

/** The plan and ok lines: what the run set out to do, and what it finished. A note from before steroid wrote them has none. */
export function planOf(note: string): string[] {
  return lines(note).filter(isContext);
}
