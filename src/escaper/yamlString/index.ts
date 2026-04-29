import {encloseInSingleQuotes} from '../../lib/addEnclosing.ts'
import {escapeOccurences} from '../../lib/escapeOccurences.ts'

const yamlStringNeedsQuoting = (value: string) => {
  // Starts with special YAML character
  if (/^[\s!#%&*,\-:>?@[\]`{|}~]/.test(value)) {
    return true
  }
  // Contains newlines
  if (/[\n\r]/.test(value)) {
    return true
  }
  // Contains colon followed by space
  if (value.includes(': ')) {
    return true
  }
  // Contains trailing whitespace
  if (/\s$/.test(value)) {
    return true
  }
  // Empty string
  if (value === '') {
    return true
  }
  // Reserved words
  if (/^(false|no|null|off|on|true|yes)$/i.test(value)) {
    return true
  }
  // Looks like a number
  if (/^-?\d+(\.\d+)?([Ee][+-]?\d+)?$/.test(value)) {
    return true
  }
  return false
}

export const escapeYamlString = (value: string) => {
  if (!yamlStringNeedsQuoting(value)) {
    return value
  }
  if (!value.includes('\'')) {
    return encloseInSingleQuotes(value, false)
  }
  const escaped = escapeOccurences(value, /"\\/g)
  return `"${escaped}"`
}
