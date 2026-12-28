type Quote = "'" | '"' | '`'

export const chooseQuote = (value: string, allowBackticks = false): Quote => {
  const single = value.match(/'/gu)?.length ?? 0
  if (!single) {
    return "'"
  }
  const double = value.match(/"/gu)?.length ?? 0
  if (allowBackticks && double && (value.match(/`/gu)?.length ?? 0) < Math.min(single, double)) {
    return '`'
  }
  return single <= double ? "'" : '"'
}

// Terser rejects a raw template containing a Unicode escape with an interpolated code point.
const unicodePrefix = String.raw`\u`
export const escapeCodePoint = (character: string) => `${unicodePrefix}{${character.codePointAt(0)!.toString(16)}}`

const escapes: Record<string, string | undefined> = {
  '\\': '\\\\',
  '\0': String.raw`\x00`,
  '\n': String.raw`\n`,
  '\r': String.raw`\r`,
  '\t': String.raw`\t`,
}

export const quoteString = (value: string, quote: Quote) => {
  const escaped = value.replaceAll(/[\0\t\n\r"'\\`]/gu, character => (character === quote ? `\\${quote}` : escapes[character] ?? character))
  return quote + escaped + quote
}
