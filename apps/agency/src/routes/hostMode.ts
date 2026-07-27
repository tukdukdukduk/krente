const marketingHostnames = new Set(['centralee.com', 'www.centralee.com']);
const agencyDemoHostname = 'agency.centralee.com';

export type HostMode = 'marketing' | 'app' | 'agency';

export function getHostMode(hostname: string): HostMode {
  return 'agency';
}

export function isMarketingHostname(hostname: string): boolean {
  return marketingHostnames.has(hostname.toLowerCase());
}

export function isAgencyHostname(hostname: string): boolean {
  if (import.meta.env.VITE_APP_MODE === 'agency') return true;
  const h = hostname.toLowerCase();
  if (h === agencyDemoHostname || h.includes('agency-centralee') || h.startsWith('agency.')) return true;
  // matches nameofagency.centralee.com
  return h.endsWith('.centralee.com') && h !== 'www.centralee.com' && h !== 'centralee.com';
}

export function extractAgencySubdomain(hostname: string): string | null {
  const h = hostname.toLowerCase();
  if (!isAgencyHostname(h)) return null;
  if (h.endsWith('.centralee.com')) return h.replace('.centralee.com', '');
  return 'agency';
}

