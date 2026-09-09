import {addEnclosing} from '../../lib/addEnclosing.ts'
import {applyReplacementMap} from '../../lib/applyReplacementMap.ts'

export const escapePythonString = (value: string) => {
  const escaped = applyReplacementMap(value, {
    '\\': '\\\\',
    '\0': String.raw`\x00`,
    '\n': String.raw`\n`,
    '\r': String.raw`\r`,
    '\t': String.raw`\t`,
  })
  return addEnclosing(escaped)
}
