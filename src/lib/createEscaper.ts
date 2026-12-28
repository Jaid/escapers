// Tagged templates receive undefined for segments with invalid escape sequences.
const cookedText = (segment: string | undefined) => {
  if (segment === undefined) {
    throw new SyntaxError('Invalid escape sequence in template text.')
  }
  return segment
}

/**
 * Creates a string escaper that also works as a template tag.
 *
 * Template text is trusted syntax. Substitutions are converted with `String(value)` before escaping.
 * The callbacks supply all required quoting and delimiters; their output is not escaped again.
 *
 * @param escapeValue - Encodes one string for the intended syntax.
 * @param finalizeArray - Formats an array of already-escaped strings. Without it, arrays are stringified as a single value.
 */
export default function createEscaper(escapeValue: (value: string) => string, finalizeArray?: (escapedItems: Array<string>) => string) {
  const escapeItem = (value: unknown) => escapeValue(String(value))
  function escape(value: string): string
  function escape(strings: TemplateStringsArray, ...values: Array<unknown>): string
  function escape(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
    if (typeof stringsOrValue === 'string') {
      return escapeValue(stringsOrValue)
    }
    let result = cookedText(stringsOrValue[0])
    for (const [index, value] of values.entries()) {
      const escaped = finalizeArray && Array.isArray(value) ? finalizeArray(Array.from(value, escapeItem)) : escapeItem(value)
      result += escaped + cookedText(stringsOrValue[index + 1])
    }
    return result
  }
  return escape
}
