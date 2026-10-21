/**
 * Find My Yojna — Safe URL Inspection Utility (safe-url.ts)
 * Validates, normalizes, and inspects external URLs without opening them.
 * Detects deceptive namespaces, authentication spoofing, and unencrypted links.
 */

export interface SafeUrlInspection {
  isValidUrl: boolean;
  isSafeScheme: boolean;
  isGovernmentDomain: boolean;
  hostname: string;
  protocol: string;
  normalizedUrl: string | null;
  riskScore: number; // 0 (safest) to 100 (dangerous)
  warnings: string[];
}

const AUTHORIZED_GOV_TLDS = ['.gov.in', '.nic.in', '.ac.in', '.res.in'];

/**
 * Validates and statically inspects a candidate URL.
 * NEVER opens or navigates to the target URL.
 */
export function inspectSafeUrl(rawUrl: string): SafeUrlInspection {
  const result: SafeUrlInspection = {
    isValidUrl: false,
    isSafeScheme: false,
    isGovernmentDomain: false,
    hostname: '',
    protocol: '',
    normalizedUrl: null,
    riskScore: 0,
    warnings: [],
  };

  if (!rawUrl || typeof rawUrl !== 'string') {
    result.warnings.push('Empty or non-string URL input.');
    return result;
  }

  let parsed: URL;
  try {
    // Prefix https:// if protocol is missing
    const candidate = rawUrl.trim().startsWith('http') ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    parsed = new URL(candidate);
  } catch {
    result.warnings.push('Malformed URL syntax.');
    result.riskScore = 80;
    return result;
  }

  result.isValidUrl = true;
  result.protocol = parsed.protocol;
  result.hostname = parsed.hostname.toLowerCase();
  result.normalizedUrl = parsed.toString();

  // 1. Protocol check
  if (parsed.protocol === 'https:') {
    result.isSafeScheme = true;
  } else if (parsed.protocol === 'http:') {
    result.isSafeScheme = false;
    result.riskScore += 25;
    result.warnings.push('Unencrypted HTTP connection detected; data sent over this link is vulnerable to interception.');
  } else {
    result.isSafeScheme = false;
    result.riskScore += 75;
    result.warnings.push(`Unsupported or dangerous protocol scheme: ${parsed.protocol}`);
    return result;
  }

  // 2. Phishing pattern: User credentials embedded in authority (e.g. https://pmkisan.gov.in@malicious.com)
  if (parsed.username || parsed.password) {
    result.riskScore = 100;
    result.warnings.push('Deceptive embedded credentials detected in URL authority string.');
  }

  // 3. Raw IP address check (e.g. http://192.168.1.1/pm-kisan)
  const isIpV4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(result.hostname);
  if (isIpV4) {
    result.riskScore += 50;
    result.warnings.push('Destination uses raw IP address instead of authoritative domain name.');
  }

  // 4. Authorized Government TLD check
  const isGov = AUTHORIZED_GOV_TLDS.some((tld) => result.hostname.endsWith(tld));
  result.isGovernmentDomain = isGov;

  if (isGov) {
    // Legitimate government domain
    result.riskScore = Math.max(0, result.riskScore - 20);
  } else {
    // Non-government domain
    if (result.hostname.includes('yojana') || result.hostname.includes('kisan') || result.hostname.includes('sarkari')) {
      result.riskScore += 30;
      result.warnings.push(
        'Non-government domain using government welfare keywords. Check carefully for impersonation.'
      );
    }
  }

  return result;
}

/**
 * Returns true if the inspected URL belongs to an authentic Indian Government domain (.gov.in / .nic.in).
 */
export function isAuthoritativeGovernmentPortal(url: string): boolean {
  const inspection = inspectSafeUrl(url);
  return inspection.isValidUrl && inspection.isGovernmentDomain && inspection.isSafeScheme;
}
