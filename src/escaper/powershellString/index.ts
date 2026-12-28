export const escapePowershellString = (value: string): string => {
  // PowerShell also recognizes U+2018 through U+201B as single-quote delimiters.
  return `'${value.replaceAll(/['\u{2018}-\u{201B}]/gu, quote => quote + quote)}'`
}
