/**
 * Shared facts for the Privacy Policy and Terms of Service.
 *
 * Kept in one place because these appear many times across both documents and
 * MUST agree — a governing-law clause that contradicts itself between pages is
 * the kind of thing an opposing lawyer opens with.
 *
 * `PROVIDER_LEGAL` is the exact legal name of the company. It is the party
 * to the contract, so it must match the incorporation documents.
 */

/** How the service is referred to publicly. */
export const SERVICE_NAME = "MyLyfe";

/** Legal counterparty: the incorporated company that operates the service. */
export const PROVIDER_LEGAL = "MyLyfe Inc.";

export const CONTACT_EMAIL = "theo@mylyfeapp.com";

/** State of incorporation. MyLyfe Inc. is a Delaware C corporation. */
export const INCORPORATION_STATE = "Delaware";

/** Business address, shown in the footer and in both legal documents. */
export const BUSINESS_ADDRESS = "205 East 85th Street, New York, NY 10028";

/**
 * Governing law follows the state of incorporation. Venue, where arbitration
 * happens and which courts hear disputes, stays in New York because that is
 * where the company operates.
 */
export const GOVERNING_STATE = INCORPORATION_STATE;
export const VENUE = "New York";

/** Minimum age. Matches the age gate in the app's sign-up flow. */
export const MIN_AGE = 13;

/** Ceiling on total liability, in USD. */
export const LIABILITY_CAP = 100;

/** Days a user has to opt out of arbitration after first accepting. */
export const ARBITRATION_OPT_OUT_DAYS = 30;

export const LAST_UPDATED = "December 11, 2026";
