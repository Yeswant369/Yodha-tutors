/**
 * Admin Access List
 * -----------------
 * Add or remove email addresses here to control who has admin portal access.
 * Emails are case-insensitive (normalised to lowercase at runtime).
 */
export const ADMIN_EMAILS: string[] = [
  'yeswantsai9@gmail.com',
  // 'another-admin@example.com',
];

/**
 * Returns true if the given email is in the admin list.
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email.toLowerCase());
}
