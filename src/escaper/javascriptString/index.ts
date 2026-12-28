import {chooseQuote, escapeCodePoint, quoteString} from '../../lib/quoteString.ts'

export const escapeJavascriptString = (value: string) => {
  const literal = quoteString(value, chooseQuote(value, !value.includes('${')))
  // Lone surrogates would otherwise become U+FFFD when the source is written as UTF-8.
  return literal.replaceAll(/\p{Surrogate}/gu, escapeCodePoint)
}
