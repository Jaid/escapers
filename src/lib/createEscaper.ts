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
  function escape(value: string): string
  function escape(strings: TemplateStringsArray, ...values: Array<unknown>): string
  function escape(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
    if (typeof stringsOrValue === 'string') {
      return escapeValue(stringsOrValue)
    }
    let result = stringsOrValue[0]
    for (const [index, value] of values.entries()) {
      const escaped = finalizeArray && Array.isArray(value) ? finalizeArray(value.map(item => escapeValue(String(item)))) : escapeValue(String(value))
      result += escaped + stringsOrValue[index + 1]
    }
    return result
  }
  return escape
}
