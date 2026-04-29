import {encloseInDoubleQuotes, encloseInSingleQuotes} from '../../lib/addEnclosing.ts'
import {chooseEnclosing} from '../../lib/chooseEnclosing.ts'
import {escapeOccurences} from '../../lib/escapeOccurences.ts'

export const escapePowershell = (value: string) => {
  if (!value) {
    return '\'\''
  }
  if (!/[\s"&'<>^|]/.test(value)) {
    return value
  }
  if (!value.includes('\'')) {
    return encloseInSingleQuotes(value, false)
  }
  if (!value.includes('"')) {
    const escaped = escapeOccurences(value, /[$`]/g, '`')
    return encloseInDoubleQuotes(escaped)
  }
  const outerSymbol = chooseEnclosing(value, {
    symbols: ['\'', '"'],
  })
  if (outerSymbol === '\'') {
    return encloseInSingleQuotes(value, '\'')
  }
  const escaped = escapeOccurences(value, /[$`]/g, '`')
  return encloseInDoubleQuotes(escaped, '`')
}
