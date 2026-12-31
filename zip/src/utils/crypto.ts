import type { ProjectBrief } from '../types';

export async function computeSha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function buildReceiptPayload(project: ProjectBrief): string {
  const roundsBlock = project.rounds
    .slice()
    .sort((a, b) => a.roundNumber - b.roundNumber)
    .map((r) => `  Round ${r.roundNumber} (${r.authorName} · ${r.timeLabel}): ${r.summary}`)
    .join('\n');

  const termsBlock = Object.entries(project.resolvedTerms)
    .map(([term, def]) => `  - "${term}" -> ${def}`)
    .join('\n');

  return [
    'CLEARBRIEF — SCOPE AGREEMENT RECEIPT',
    '====================================',
    `Project: ${project.title}`,
    `Status: ${project.status}`,
    `Created: ${project.dateLabel}`,
    `Locked At: ${project.lockedAtLabel || 'Pending Lock'}`,
    `SHA-256: ${project.sha256Hash || 'Computed on lock'}`,
    '',
    'ORIGINAL REQUEST',
    '----------------',
    project.originalRequest,
    '',
    'CLARIFIED CLIENT STATEMENT',
    '--------------------------',
    project.clientHearSummary,
    '',
    'TIMELINE EVOLUTION',
    '------------------',
    `Initially said: ${project.initialTimeline} -> Agreed: ${project.agreedTimeline}`,
    '',
    'RESOLVED TERMS',
    '--------------',
    termsBlock || '  (None recorded yet)',
    '',
    'CONVERSATION ROUNDS',
    '-------------------',
    roundsBlock || '  (No rounds recorded yet)',
    '',
    'CLIENT EMAIL DRAFT',
    '------------------',
    project.emailDraft,
    '',
    'ATTACHMENTS',
    '-----------',
    project.attachmentNames.length > 0 ? project.attachmentNames.map((n) => `  - ${n}`).join('\n') : '  (None)',
  ].join('\n');
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatShortDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatTimeStamp(date: Date = new Date()): string {
  const d = formatShortDate(date);
  const t = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${d} · ${t}`;
}

export function safeSlug(text: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `brief-${Date.now()}`;
}
