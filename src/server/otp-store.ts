export type OtpRecord = {
  hash: string;
  expires: number;
  tries: number;
  sentAt: number;
  ip: string;
};

const records = new Map<string, OtpRecord>();
const ipHits = new Map<string, number[]>();

export function readOtp(uid: string): OtpRecord | undefined {
  return records.get(uid);
}

export function writeOtp(uid: string, record: OtpRecord) {
  records.set(uid, record);
}

export function clearOtp(uid: string) {
  records.delete(uid);
}

export function ipLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((stamp) => now - stamp < 10 * 60_000);
  if (recent.length >= 8) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}
