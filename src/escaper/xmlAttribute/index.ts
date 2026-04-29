import {addEnclosing} from '../../lib/addEnclosing.ts'

export const escapeXmlAttribute = (value: string) => {
  if (!/[\s"']/.test(value)) {
    return value
  }
  return addEnclosing(value, {
    escape: false,
  })
}
