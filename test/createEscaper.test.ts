import {describe, expect, test} from 'bun:test'

import createEscaper, {escapePowershellString} from '../src/main.ts'
import {bash, run} from './lib/runtime.ts'

const enclose = (value: string) => `<${value}>`
describe('createEscaper', () => {
  test('escapes direct string input, including the empty string', () => {
    const escape = createEscaper(enclose)
    expect(escape('hello')).toBe('<hello>')
    expect(escape('')).toBe('<>')
  })
  test('escapes substitutions but leaves trusted template text unchanged', () => {
    const escape = createEscaper(enclose)
    expect(escape`before <trusted> ${'a'} between ${'b'} after`).toBe('before <trusted> <a> between <b> after')
    expect(escape`${'a'}${'b'}`).toBe('<a><b>')
  })
  test('does not invoke the encoder for templates without substitutions', () => {
    const escape = createEscaper(() => {
      throw new Error('No substitution should be escaped.')
    })
    expect(escape`literal text`).toBe('literal text')
    expect(escape``).toBe('')
  })
  test('uses cooked template text and preserves whitespace', () => {
    const escape = createEscaper(enclose)
    expect(escape`\n\t${' a\r\nb '}\\end`).toBe('\n\t< a\r\nb >\\end')
  })
  test('converts scalar substitutions to strings before encoding', () => {
    const seen: Array<string> = []
    const escape = createEscaper(value => {
      seen.push(value)
      return enclose(value)
    })
    const values = [123, false, null, undefined, 7n, Symbol('name'), {toString: () => 'custom'}]
    for (const value of values) {
      expect(escape`${value}`).toBe(enclose(String(value)))
    }
    expect(seen).toEqual(values.map(String))
  })
  test('treats arrays as a single string without an array formatter', () => {
    const escape = createEscaper(enclose)
    expect(escape`${['a', 'b']}`).toBe('<a,b>')
    expect(escape`${[]}`).toBe('<>')
  })
  test('passes escaped array items to the formatter exactly once', () => {
    const encoded: Array<string> = []
    const formatted: Array<Array<string>> = []
    const escape = createEscaper(value => {
      encoded.push(value)
      return enclose(value)
    }, items => {
      formatted.push(items)
      return `[${items.join(' | ')}]`
    })
    expect(escape`values: ${['a', 'b']}`).toBe('values: [<a> | <b>]')
    expect(encoded).toEqual(['a', 'b'])
    expect(formatted).toEqual([['<a>', '<b>']])
  })
  test('only formats array substitutions, not scalar or direct calls', () => {
    const escape = createEscaper(enclose, items => items.join(' '))
    expect(escape('a')).toBe('<a>')
    expect(escape`${'a'} ${['b', 'c']} ${'d'}`).toBe('<a> <b> <c> <d>')
    expect(escape`${[]}`).toBe('')
  })
  test('lets the formatter decide how to represent an empty array', () => {
    const escape = createEscaper(enclose, items => `[${items.join(', ')}]`)
    expect(escape`${[]}`).toBe('[]')
  })
  test('converts array elements to strings without recursively serializing them', () => {
    const escape = createEscaper(enclose, items => `[${items.join(', ')}]`)
    expect(escape`${[123, null, undefined, ['a', 'b']]}`).toBe('[<123>, <null>, <undefined>, <a,b>]')
  })
  test('does not mutate caller arrays', () => {
    const values = Object.freeze(['a', 'b'])
    const escape = createEscaper(enclose, items => {
      items.push('<extra>')
      return items.join(' ')
    })
    expect(escape`${values}`).toBe('<a> <b> <extra>')
    expect(values).toEqual(['a', 'b'])
  })
  test('copies encoder and formatter output literally without re-escaping it', () => {
    const escape = createEscaper(() => '$& ${unchanged}', items => `"${items.join(' $$ ')}"`)
    expect(escape`${'a'}`).toBe('$& ${unchanged}')
    expect(escape`${['a', 'b']}`).toBe('"$& ${unchanged} $$ $& ${unchanged}"')
  })
  test('propagates encoder failures', () => {
    const error = new Error('Cannot encode this value.')
    const escape = createEscaper(() => {
      throw error
    })
    expect(() => escape('value')).toThrow(error)
    expect(() => escape`${'value'}`).toThrow(error)
  })
  test('propagates formatter failures', () => {
    const error = new Error('Cannot format this array.')
    const escape = createEscaper(enclose, () => {
      throw error
    })
    expect(() => escape`${['value']}`).toThrow(error)
  })
  test('keeps separate encoders independent and does not cache values', () => {
    let calls = 0
    const first = createEscaper(value => `${++calls}:${value}`)
    const second = createEscaper(enclose)
    expect(first('a')).toBe('1:a')
    expect(second('a')).toBe('<a>')
    expect(first`${'a'}`).toBe('2:a')
  })
  test('can reuse a built-in encoder with custom array syntax', () => {
    const escape = createEscaper(escapePowershellString, items => `@(${items.join(', ')})`)
    expect(escape`$values = ${['Don’t', '$HOME']}`).toBe("$values = @('Don’’t', '$HOME')")
  })
})
const escapePosix = createEscaper(value => `'${value.replaceAll("'", "'\"'\"'")}'`, items => items.join(' '))
describe('custom POSIX escaper', () => {
  test('supports direct quoting and argument-array templates', () => {
    expect(escapePosix("can't")).toBe("'can'\"'\"'t'")
    expect(escapePosix`cat -- ${['notes.txt', 'draft 1.txt']}`).toBe("cat -- 'notes.txt' 'draft 1.txt'")
  })
  test('keeps carriage returns literal rather than adding Bash-specific syntax', () => {
    expect(escapePosix('a\rb')).toBe("'a\rb'")
  })
  test.skipIf(!bash)('preserves argument boundaries when executed', async () => {
    const values = ['', 'hello world', "can't!", '$HOME', '$(printf INJECTED)', 'a;b', String.raw`a\b`, 'a\nb', 'Don’t', '😀']
    const source = escapePosix`printf '%s\\0' ${values}`
    expect(await run([bash!, '--noprofile', '--norc', '--posix', '-c', source])).toBe(`${values.join('\0')}\0`)
  })
})
