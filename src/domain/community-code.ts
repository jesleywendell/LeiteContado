const NOT_ALPHANUMERIC = /[^A-Z0-9]/g;

export const COMMUNITY_CODE_PATTERN = /^[A-Z0-9]{6,16}$/;

/** People type codes from paper or hear them aloud: case, spaces and dashes do not matter. */
export function normalizeCommunityCode(typed: string): string {
  return typed.toUpperCase().replace(NOT_ALPHANUMERIC, '');
}

/** "K7QM4XT2" is read more easily as "K7QM-4XT2". */
export function formatCommunityCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}
