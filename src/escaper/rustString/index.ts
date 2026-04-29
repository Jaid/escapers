import {encloseInDoubleQuotes} from '../../lib/addEnclosing.ts'
import {applyReplacementMap} from '../../lib/applyReplacementMap.ts'

export const escapeRustString = (value: string) => {
  if (value.includes('\n') && !value.includes('"#')) {
    return `r#"${value}"#`
  }
  const escaped = applyReplacementMap(value, {
    '\\': '\\\\',
    '\n': String.raw`\n`,
    '\r': String.raw`\r`,
    '\t': String.raw`\t`,
  })
  return encloseInDoubleQuotes(escaped)
}
