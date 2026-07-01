const marketingHostnames = new Set(["centralee.com", "www.centralee.com"]);

export function isMarketingHostname(hostname: string) {
  return marketingHostnames.has(hostname.toLowerCase());
}
