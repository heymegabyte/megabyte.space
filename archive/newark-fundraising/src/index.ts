import type { Config } from './config.ts';
import type { MailingResult } from './types.ts';
import { getRankedProspects, type RawProspect } from './prospects.ts';
import { validateAddress, validateProspects } from './validation.ts';
import { previewLetter } from './mailer.ts';
import { generateReport } from './report.ts';

/** Explicitly supplied data only. No address list, local files or external requests. */
export function previewCampaign(rows: readonly RawProspect[], config: Config) {
  if (!config.sender.name.trim() || !config.sender.company.trim() || !validateAddress(config.sender).valid) {
    throw new Error('Invalid sender');
  }
  const { valid, invalid } = validateProspects(getRankedProspects(rows));
  const previews = valid.map((recipient) => previewLetter(recipient, config));
  const skipped = invalid.map(({ prospect, result }): MailingResult => ({
    prospectId: prospect.id,
    prospectName: prospect.name,
    status: 'skipped',
    error: result.errors.join(', '),
    timestamp: new Date().toISOString(),
  }));
  const report = generateReport([...previews.map(({ result }) => result), ...skipped], rows.length);
  return { previews, report };
}
