export const escapePowershellString = (value: string): string => {
  if (!value) {
    return "''"
  }
  if (!value.includes("'")) {
    return `'${value}'`
  }
  if (!value.includes('"')) {
    // Use double-quoted string; escape backtick first (before $, to avoid double-escaping)
    const escaped = value.replaceAll('`', '``').replaceAll('$', '`$')
    return `"${escaped}"`
  }
  // Both quote types present: use single-quoted string with '' escaping for single quotes
  return `'${value.replaceAll("'", "''")}'`
}
