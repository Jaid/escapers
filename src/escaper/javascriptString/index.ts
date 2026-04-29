import {addEnclosing} from '../../lib/addEnclosing.ts'
import {applyReplacementMap} from '../../lib/applyReplacementMap.ts'

export const escapeJavascriptString = (value: string) => {
  const escaped = applyReplacementMap(value, {
    '\\': '\\\\',
    '\n': String.raw`\n`,
    '\r': String.raw`\r`,
    '\t': String.raw`\t`,
  })
  const symbols = ['\'', '"']
  if (!value.includes('${')) {
    symbols.push('`')
  }
  return addEnclosing(escaped, {
    symbols,
  })
}
