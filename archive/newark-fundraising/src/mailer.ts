import type { Config } from './config.ts';
import type { MailingResult, Prospect } from './types.ts';
import { generateLetterHtml, generateLetterText } from './letter.ts';
import { validateProspect } from './validation.ts';

/** Create the two original proof formats in memory. There is no delivery transport. */
export function previewLetter(prospect: Prospect, config: Config) {
  const validation = validateProspect(prospect);
  if (!validation.valid) throw new Error(validation.errors.join(', '));
  const result: MailingResult = {
    prospectId: prospect.id,
    prospectName: prospect.name,
    status: 'dry_run',
    timestamp: new Date().toISOString(),
  };
  return {
    result,
    text: generateLetterText(prospect, config),
    html: generateLetterHtml(prospect, config),
  };
}

export function previewTestLetter(config: Config) {
  const { name, company, ...address } = config.sender;
  return previewLetter({ id: 0, name: company || name, address, category: 'nonprofit', tier: 'supporter', score: 100 }, config);
}
