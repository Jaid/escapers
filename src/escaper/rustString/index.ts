import {escapeCodePoint, quoteString} from '../../lib/quoteString.ts'

export const escapeRustString = (value: string) => {
  // Rust normalizes CRLF before parsing raw strings and rejects bare CR and unescaped direction controls.
  if (value.includes('\n') && !value.includes('"#') && !/[\p{Bidi_Control}\r]/u.test(value)) {
    return `r#"${value}"#`
  }
  return quoteString(value, '"').replaceAll(/\p{Bidi_Control}/gu, escapeCodePoint)
}
