import {encloseInDoubleQuotes, encloseInSingleQuotes} from '../../lib/addEnclosing.ts'
import {escapeOccurences} from '../../lib/escapeOccurences.ts'

export const escapeBash = (value: string) => {
  if (!value) {
    return '\'\''
  }
  if (!/[\s"']/.test(value)) {
    return value
  }
  if (value.includes('\'')) {
    const escaped = escapeOccurences(value, /[!$\\`]/g, '\\')
    return encloseInDoubleQuotes(escaped)
  }
  return encloseInSingleQuotes(value, false)
}
