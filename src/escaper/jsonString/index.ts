import {encloseInDoubleQuotes} from '../../lib/addEnclosing.ts'
import {applyReplacementMap} from '../../lib/applyReplacementMap.ts'

export const escapeJsonString = (value: string) => {
  let escaped = applyReplacementMap(value, {
    '\\': '\\\\',
    '\n': String.raw`\n`,
    '\r': String.raw`\r`,
    '\t': String.raw`\t`,
    '\b': String.raw`\b`,
    '\f': String.raw`\f`,
  })
  // Escape other control characters (U+0000 to U+001F)
  escaped = escaped.replaceAll(/[\u0000-\u001F]/g, char => {
    const code = char.codePointAt(0)!
    return String.raw`\u${code.toString(16).padStart(4, '0')}`
  })
  return encloseInDoubleQuotes(escaped)
}
