import {describe, expect, test} from 'bun:test'

import createEscaper, {escapePowershellString} from '../src/main.ts'

const enclose = (value: string) => `<${value}>`
const escape = createEscaper(enclose)
describe('createEscaper', () => {
  test('distinguishes direct strings from trusted, cooked template text', () => {
    expect(escape('')).toBe('<>')
    expect(escape``).toBe('')
    expect(escape`\n<trusted> ${' a\r\nb '}${'c'}\\end`).toBe('\n<trusted> < a\r\nb ><c>\\end')
    expect(() => escape`before ${'x'}\x`).toThrow(SyntaxError)
  })
  test('converts values to strings before encoding, including unformatted arrays', () => {
    const seen: Array<string> = []
    const record = createEscaper(value => {
      seen.push(value)
      return value
    })
    const values = [123, false, null, undefined, 7n, Symbol('name'), {toString: () => 'custom'}, ['a', 'b'], []]
    for (const value of values) {
      record`${value}`
    }
    expect(seen).toEqual(values.map(String))
  })
  test('only formats arrays, passing a fresh list of escaped items even for empty arrays', () => {
    const format = createEscaper(enclose, items => {
      items.push('$&')
      return `[${items.join(' | ')}]`
    })
    const input = Object.freeze([1, null, ['a', 'b']])
    expect(format('a')).toBe('<a>')
    expect(format`${'a'} ${input} ${[]}`).toBe('<a> [<1> | <null> | <a,b> | $&] [$&]')
  })
  test('supports a built-in encoder with custom array syntax', () => {
    const format = createEscaper(escapePowershellString, items => `@(${items.join(', ')})`)
    expect(format`$values = ${['Don’t', '$HOME']}`).toBe("$values = @('Don’’t', '$HOME')")
  })
  test('propagates encoder and array formatter errors', () => {
    const error = new Error('Rejected input.')
    const fail = () => {
      throw error
    }
    expect(() => createEscaper(fail)('a')).toThrow(error)
    expect(() => createEscaper(enclose, fail)`${[]}`).toThrow(error)
  })
})
