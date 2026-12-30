import type { Prospect, ProspectCategory, DonationTier } from './types.ts';

export interface RawProspect {
  name: string;
  address_line1: string;
  city: string;
  state: string;
  zip: string;
  category: ProspectCategory;
  anchor?: boolean;
}

function categoryToTier(category: ProspectCategory, anchor = false): DonationTier {
  if (anchor) return 'anchor';

  const impactCategories: ProspectCategory[] = ['corporate', 'financial', 'foundation'];
  if (impactCategories.includes(category)) return 'impact';

  const sponsorCategories: ProspectCategory[] = [
    'healthcare', 'legal', 'professional_services', 'university', 'technology', 'utility',
  ];
  if (sponsorCategories.includes(category)) return 'sponsor';

  return 'supporter';
}

function scoreProspect(category: ProspectCategory, tier: DonationTier, city: string): number {
  let score = 50;

  const tierScores: Record<DonationTier, number> = {
    anchor: 40,
    impact: 25,
    sponsor: 15,
    supporter: 5,
  };
  score += tierScores[tier];

  if (city.toLowerCase() === 'newark') score += 10;

  const csrCategories: ProspectCategory[] = ['foundation', 'corporate', 'financial'];
  if (csrCategories.includes(category)) score += 5;

  return Math.min(score, 100);
}

export function getProspects(rawProspects: readonly RawProspect[]): Prospect[] {
  return rawProspects.map((raw, index) => {
    const tier = categoryToTier(raw.category, raw.anchor);
    const score = scoreProspect(raw.category, tier, raw.city);
    return {
      id: index + 1,
      name: raw.name,
      address: {
        address_line1: raw.address_line1,
        address_city: raw.city,
        address_state: raw.state,
        address_zip: raw.zip,
      },
      category: raw.category,
      tier,
      score,
    };
  });
}

export function getRankedProspects(rows: readonly RawProspect[]): Prospect[] {
  return getProspects(rows).sort((a, b) => b.score - a.score);
}

export function getProspectsByTier(rows: readonly RawProspect[], tier: DonationTier): Prospect[] {
  return getRankedProspects(rows).filter((p) => p.tier === tier);
}

export function getProspectCount(rawProspects: readonly RawProspect[]): number {
  return rawProspects.length;
}
