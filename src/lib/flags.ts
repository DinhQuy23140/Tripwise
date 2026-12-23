/**
 * Stays off until the legal review of Decree 147/2024/ND-CP is finished. Turning it on also needs the
 * Firestore document `config/library` with `enabled: true`, which the security rules check.
 */
export const PUBLIC_LIBRARY_ENABLED = process.env.EXPO_PUBLIC_LIBRARY_ENABLED === 'true';

export const LEGAL_VERSION = '1.0';
