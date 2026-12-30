import type { CampaignReport, MailingResult } from './types.ts';

export function generateReport(results: MailingResult[], totalProspects: number): CampaignReport {
  return {
    totalProspects,
    sent: results.filter((r) => r.status === 'sent').length,
    failed: results.filter((r) => r.status === 'failed').length,
    skipped: results.filter((r) => r.status === 'skipped').length,
    dryRun: results.filter((r) => r.status === 'dry_run').length,
    results,
    generatedAt: new Date().toISOString(),
  };
}
