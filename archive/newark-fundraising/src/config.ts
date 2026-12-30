import type { Address } from './types.ts';

export interface Config {
  sender: Address & { name: string; company: string };
  donationUrl: string;
}
