const SITES: Record<string, string> = { 'epic7tools.dev': 'epic7tools', 'e7gw.xyz': 'E7GW', 'game8.jp': 'Game8' };

/** 外部出處顯示站名；沒列的站顯示網域。 */
export function srcName(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, '');
  return SITES[host] ?? host;
}
