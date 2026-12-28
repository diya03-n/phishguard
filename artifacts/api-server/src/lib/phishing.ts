export interface Indicator {
  name: string;
  description: string;
  severity: "low" | "medium" | "high";
  triggered: boolean;
}

export interface PhishingAnalysis {
  domain: string;
  riskScore: number;
  verdict: "safe" | "suspicious" | "phishing";
  indicators: Indicator[];
}

const SUSPICIOUS_TLDS = [
  ".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".club", ".online",
  ".site", ".win", ".loan", ".download", ".stream", ".gdn", ".racing",
  ".review", ".vip", ".bid", ".date", ".faith",
];

const PHISHING_KEYWORDS = [
  "login", "signin", "sign-in", "logon", "log-in",
  "account", "verify", "secure", "update", "confirm",
  "banking", "paypal", "apple", "google", "microsoft",
  "amazon", "netflix", "dropbox", "facebook", "instagram",
  "password", "credential", "wallet", "crypto", "bitcoin",
];

const TRUSTED_DOMAINS = [
  "google.com", "microsoft.com", "apple.com", "amazon.com",
  "facebook.com", "twitter.com", "github.com", "linkedin.com",
  "netflix.com", "paypal.com", "dropbox.com", "instagram.com",
  "wikipedia.org", "youtube.com", "reddit.com", "stackoverflow.com",
];

const URL_SHORTENERS = [
  "bit.ly", "tinyurl.com", "goo.gl", "ow.ly", "t.co",
  "buff.ly", "adf.ly", "is.gd", "cli.gs", "tiny.cc", "rb.gy",
];

function extractDomain(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname.toLowerCase();
  } catch {
    return urlStr.toLowerCase();
  }
}

function extractPath(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    return (parsed.pathname + parsed.search).toLowerCase();
  } catch {
    return "";
  }
}

function getBaseDomain(domain: string): string {
  const parts = domain.split(".");
  if (parts.length >= 2) {
    return parts.slice(-2).join(".");
  }
  return domain;
}

export function analyzeUrl(rawUrl: string): PhishingAnalysis {
  let url = rawUrl.trim();
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
  }

  const domain = extractDomain(url);
  const path = extractPath(url);
  const baseDomain = getBaseDomain(domain);
  const fullText = (domain + path).toLowerCase();

  const indicators: Indicator[] = [];

  // 1. IP address in URL
  const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
  const ipInUrl = /(\d{1,3}\.){3}\d{1,3}/;
  indicators.push({
    name: "IP Address in URL",
    description: "URL uses a raw IP address instead of a domain name — a common phishing tactic to bypass domain-based detection.",
    severity: "high",
    triggered: ipPattern.test(domain) || ipInUrl.test(domain),
  });

  // 2. Suspicious TLD
  const hasSuspiciousTld = SUSPICIOUS_TLDS.some((tld) => domain.endsWith(tld));
  indicators.push({
    name: "Suspicious Top-Level Domain",
    description: "The domain uses a TLD frequently abused by phishing campaigns (.tk, .ml, .xyz, etc.).",
    severity: "medium",
    triggered: hasSuspiciousTld,
  });

  // 3. Phishing keywords in domain
  const domainKeywords = PHISHING_KEYWORDS.filter((kw) => domain.includes(kw));
  indicators.push({
    name: "Phishing Keywords in Domain",
    description: `Domain contains suspicious keywords commonly used to impersonate legitimate services: ${domainKeywords.length > 0 ? domainKeywords.join(", ") : "none"}.`,
    severity: "high",
    triggered: domainKeywords.length > 0,
  });

  // 4. Phishing keywords in path
  const pathKeywords = PHISHING_KEYWORDS.filter((kw) => path.includes(kw));
  indicators.push({
    name: "Phishing Keywords in Path",
    description: `URL path contains terms associated with credential harvesting or account takeover: ${pathKeywords.length > 0 ? pathKeywords.join(", ") : "none"}.`,
    severity: "medium",
    triggered: pathKeywords.length > 0,
  });

  // 5. No HTTPS
  const isHttp = rawUrl.startsWith("http://") && !rawUrl.startsWith("https://");
  indicators.push({
    name: "No HTTPS Encryption",
    description: "The URL uses plain HTTP instead of HTTPS, meaning traffic is unencrypted and susceptible to interception.",
    severity: "medium",
    triggered: isHttp,
  });

  // 6. Excessive subdomains
  const subdomainCount = domain.split(".").length - 2;
  indicators.push({
    name: "Excessive Subdomains",
    description: "URL contains an unusually large number of subdomains, a technique used to disguise malicious domains.",
    severity: "medium",
    triggered: subdomainCount >= 3,
  });

  // 7. Long URL
  indicators.push({
    name: "Abnormally Long URL",
    description: "URL is excessively long (over 100 characters), which is unusual for legitimate sites and often masks obfuscated destinations.",
    severity: "low",
    triggered: url.length > 100,
  });

  // 8. Hyphen abuse in domain
  const hyphenCount = (domain.match(/-/g) || []).length;
  indicators.push({
    name: "Hyphen Abuse in Domain",
    description: "Domain contains multiple hyphens — a common technique for creating convincing-looking fake domains (e.g. paypal-secure-login.com).",
    severity: "medium",
    triggered: hyphenCount >= 3,
  });

  // 9. Brand name in subdomain (typosquatting)
  const trustedInSubdomain = TRUSTED_DOMAINS.some((td) => {
    const brand = td.split(".")[0];
    return domain.includes(brand) && !domain.endsWith(td) && !domain.endsWith("." + td);
  });
  indicators.push({
    name: "Brand Name in Subdomain",
    description: "A well-known brand name appears in the subdomain but the actual domain differs — a classic typosquatting strategy.",
    severity: "high",
    triggered: trustedInSubdomain,
  });

  // 10. URL shortener
  const isShortener = URL_SHORTENERS.some((s) => domain === s || domain.endsWith("." + s));
  indicators.push({
    name: "URL Shortener",
    description: "This URL uses a link-shortening service, which can mask the true destination from users.",
    severity: "low",
    triggered: isShortener,
  });

  // 11. @ symbol in URL
  const hasAtSymbol = url.includes("@");
  indicators.push({
    name: "@ Symbol in URL",
    description: "The URL contains an @ symbol, which can be used to trick users — browsers ignore everything before @ in a URL.",
    severity: "high",
    triggered: hasAtSymbol,
  });

  // 12. Double slashes in path (redirect trick)
  const hasDoubleSlash = path.includes("//");
  indicators.push({
    name: "Redirect Trick (Double Slash)",
    description: "URL path contains double slashes which may be used in open-redirect attacks to redirect to a malicious site.",
    severity: "medium",
    triggered: hasDoubleSlash,
  });

  // 13. Encoded characters
  const encodedCount = (url.match(/%[0-9a-fA-F]{2}/g) || []).length;
  indicators.push({
    name: "Excessive URL Encoding",
    description: "URL contains many percent-encoded characters, commonly used to obfuscate malicious URLs and bypass filters.",
    severity: "medium",
    triggered: encodedCount >= 4,
  });

  // 14. Special characters in domain
  const specialInDomain = /[^a-z0-9.\-]/.test(domain);
  indicators.push({
    name: "Special Characters in Domain",
    description: "Domain contains unusual characters that may indicate an internationalized domain name (IDN) homograph attack.",
    severity: "high",
    triggered: specialInDomain,
  });

  // 15. Trusted domain (negative indicator)
  const isTrusted = TRUSTED_DOMAINS.includes(baseDomain);
  indicators.push({
    name: "Known Trusted Domain",
    description: "This domain is on the list of widely trusted, established websites.",
    severity: "low",
    triggered: isTrusted,
  });

  // Calculate risk score
  const weights: Record<string, number> = {
    "IP Address in URL": 25,
    "Phishing Keywords in Domain": 20,
    "Brand Name in Subdomain": 20,
    "@ Symbol in URL": 18,
    "Special Characters in Domain": 18,
    "Suspicious Top-Level Domain": 12,
    "Phishing Keywords in Path": 10,
    "No HTTPS Encryption": 10,
    "Excessive Subdomains": 8,
    "Redirect Trick (Double Slash)": 8,
    "Hyphen Abuse in Domain": 7,
    "Excessive URL Encoding": 7,
    "Abnormally Long URL": 4,
    "URL Shortener": 4,
    "Known Trusted Domain": -40,
  };

  let riskScore = 0;
  for (const indicator of indicators) {
    if (indicator.triggered) {
      riskScore += weights[indicator.name] ?? 0;
    }
  }

  riskScore = Math.max(0, Math.min(100, riskScore));

  let verdict: "safe" | "suspicious" | "phishing";
  if (riskScore >= 50) {
    verdict = "phishing";
  } else if (riskScore >= 20) {
    verdict = "suspicious";
  } else {
    verdict = "safe";
  }

  return { domain, riskScore, verdict, indicators };
}
