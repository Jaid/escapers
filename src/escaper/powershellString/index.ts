export const escapePowershellString = (value: string): string => {
  // PowerShell also recognizes U+2018 through U+201B as single-quote delimiters.
  return `'${value.replaceAll(/['\u2018-\u201B]/gu, quote => quote + quote)}'`
}
