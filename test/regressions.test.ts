import {describe, expect, test} from 'bun:test'

import {addEnclosing} from '../src/lib/addEnclosing.ts'
import {chooseEnclosing} from '../src/lib/chooseEnclosing.ts'
import {escapeOccurrences} from '../src/lib/escapeOccurrences.ts'
import * as escapers from '../src/main.ts'
import {bash, powershell, python, run, runPowershell} from './lib/runtime.ts'

const {escapeBash, escapePowershell, escapePowershellString, escapePythonString, escapeXmlAttribute, escapeYamlString} = escapers
const values = [
  '',
  'bar',
  ' ',
  ' leading',
  'trailing ',
  '\t',
  '\r',
  '\n',
  'a\r\nb\nc\r',
  "McDonald's",
  '"Amogus"',
  'It\'s a so-called "widget".',
  'Don’t',
  '‘’‚‛',
  '“”„‟',
  'ඞ😀',
  '\u200B',
  '$value',
  '$(1+2)',
  String.raw`a\b`,
  '`value`',
  "can't!",
  'a,b',
]
const singleQuotes = ["'", '‘', '’', '‚', '‛']
const doubleQuotes = ['"', '“', '”', '„', '‟']
const powershellValues = [
  ...values,
  'one;Write-Output(123)',
  ...singleQuotes.map(quote => `safe${quote};Write-Output(123);#`),
  ...doubleQuotes.map(quote => `it's safe${quote};Write-Output(123);#`),
  ...singleQuotes.flatMap(left => singleQuotes.map(right => left + right)),
]
if (process.env.CI) {
  test('CI has the interpreters needed for escaping regressions', () => {
    expect(bash).toBeDefined()
    expect(powershell).toBeDefined()
    expect(python).toBeDefined()
  })
}
describe('shell round trips', () => {
  test.skipIf(!bash)('Bash preserves complete arguments without expansion or execution', async () => {
    const inputs = [...values, '$(printf${IFS}INJECTED)', '$HOME', 'a;b', 'a|b', 'a&b', '*.ts', '~', '{a,b}', '<(printf INJECTED)', '-n']
    const source = escapeBash`printf '%s\\0' ${inputs}`
    expect(await run([bash!, '--noprofile', '--norc', '-c', source])).toBe(`${inputs.join('\0')}\0`)
  })
  test.skipIf(!powershell)('PowerShell preserves arguments and smart quotes without execution', async () => {
    const source = escapePowershell`function Capture-Arguments { [Console]::Write((ConvertTo-Json -InputObject @($args) -Compress)) }; Capture-Arguments ${powershellValues}`
    expect(JSON.parse(await runPowershell(source))).toEqual(powershellValues)
  })
  test.skipIf(!powershell)('PowerShell string literals preserve every recognized quote', async () => {
    const literals = powershellValues.map(value => escapePowershellString(value)).join(', ')
    const source = `$values = @(${literals}); [Console]::Write((ConvertTo-Json -InputObject $values -Compress))`
    expect(JSON.parse(await runPowershell(source))).toEqual(powershellValues)
  })
  test('PowerShell argument and string APIs share scalar quoting', () => {
    for (const value of powershellValues) {
      expect(escapePowershell(value)).toBe(escapePowershellString(value))
    }
  })
})
describe('XML attributes', () => {
  const inputs = [...values, 'A & B', '<tag>', '&amp;', '&#xA;', 'a\tb\r\nc', '\'" injected="yes', ']]>']
  test.skipIf(!python)('attributes survive XML parsing exactly', async () => {
    const documents = inputs.map(value => escapeXmlAttribute`<x value=${value}/>`)
    const source = 'import json,sys,xml.etree.ElementTree as ET; sys.stdout.write(json.dumps([ET.fromstring(text).attrib for text in json.load(sys.stdin)]))'
    const output = await run([python!, '-c', source], JSON.stringify(documents))
    expect(JSON.parse(output)).toEqual(inputs.map(value => ({value})))
  })
  test('quotes empty values and uses character references for normalized whitespace', () => {
    expect(escapeXmlAttribute('')).toBe('""')
    expect(escapeXmlAttribute('a\tb\r\nc')).toBe('"a&#x9;b&#xD;&#xA;c"')
    expect(escapeXmlAttribute('&amp;')).toBe('"&amp;amp;"')
  })
})
describe('Python strings', () => {
  const inputs = [...values, '\0', 'a\0b', '\0' + '7', '\0ff', String.raw`\x00`, '\0\\x00']
  test('NUL uses a fixed-width escape', () => {
    expect(escapePythonString('a\0b')).toBe(String.raw`'a\x00b'`)
    expect(escapePythonString('\0' + '7')).toBe(String.raw`'\x007'`)
  })
  test.skipIf(!python)('Python parses escaped strings without losing NUL or whitespace', async () => {
    const literals = inputs.map(value => escapePythonString(value))
    const source = 'import ast,json,sys; sys.stdout.write(json.dumps([ast.literal_eval(text) for text in json.load(sys.stdin)]))'
    expect(JSON.parse(await run([python!, '-c', source], JSON.stringify(literals)))).toEqual(inputs)
  })
})
describe('YAML strings', () => {
  const controls = Array.from({length: 160}, (_, index) => String.fromCodePoint(index))
  const inputs = [
    ...values,
    ...controls,
    'hello # world',
    '#comment',
    '+123',
    '-123',
    '0x20',
    '0o77',
    '1e3',
    '.nan',
    '.inf',
    'true',
    'false',
    'null',
    '~',
    'yes',
    'on',
    '2026-09-09',
    '12:34:56',
    '---',
    '...',
    '{key: value}',
    '[a,b]',
    'comma,',
    'key: value',
    ':',
    '!!str text',
    '*alias',
    '&anchor',
    "a'b\"c\\d\n",
    '\0' + '7',
    '\u0085',
    '\u2028',
    '\u2029',
    '\uFEFF',
    '\uFFFE',
    '\uFFFF',
  ]
  test('printable values use YAML single quotes, not JSON strings', () => {
    expect(escapeYamlString('bar')).toBe("'bar'")
    expect(escapeYamlString("can't")).toBe("'can''t'")
    expect(escapeYamlString(String.raw`C:\folder`)).toBe(String.raw`'C:\folder'`)
  })
  test('control characters use YAML escape sequences', () => {
    expect(escapeYamlString('\0\u0007\u000B\u001B\u0085\u2028\u2029')).toBe(String.raw`"\0\a\v\e\N\L\P"`)
  })
  test('scalars round-trip standalone, in mappings and in flow sequences', () => {
    for (const value of inputs) {
      const literal = escapeYamlString(value)
      expect(literal).not.toMatch(/[\n\r\u0085\u2028\u2029]/u)
      expect(Bun.YAML.parse(literal)).toBe(value)
      expect(Bun.YAML.parse(escapeYamlString`value: ${value}`)).toEqual({value})
      expect(Bun.YAML.parse(escapeYamlString`[${value}]`)).toEqual([value])
      expect(Bun.YAML.parse(escapeYamlString`{value: ${value}}`)).toEqual({value})
    }
  })
  test('arrays keep commas inside elements and preserve string coercion', () => {
    const array = ['bar', 'comma,', 'Burger King', 123, null, undefined, ['a', 'b']]
    expect(Bun.YAML.parse(escapeYamlString`value: ${array}`)).toEqual({value: array.map(String)})
    expect(Bun.YAML.parse(escapeYamlString`${['a,b']}`)).toEqual(['a,b'])
    expect(Bun.YAML.parse(escapeYamlString`value: ${[]}`)).toEqual({value: []})
  })
  test('deterministic mixed Unicode strings round-trip', () => {
    let state = 0x12_34_56_78
    const next = () => {
      state = Math.imul(state, 1_664_525) + 1_013_904_223 >>> 0
      return state
    }
    const alphabet = [...inputs.join('')]
    for (let iteration = 0; iteration < 1000; iteration++) {
      const length = next() % 40
      let value = ''
      for (let index = 0; index < length; index++) {
        value += alphabet[next() % alphabet.length]
      }
      expect(Bun.YAML.parse(escapeYamlString`value: ${value}`)).toEqual({value})
    }
  })
})
describe('literal delimiters', () => {
  test('counts regex metacharacters literally', () => {
    expect(chooseEnclosing('aaa.', {symbols: ['.', 'a']})).toBe('.')
    expect(chooseEnclosing('a[b', {symbols: ['[', ']']})).toBe(']')
    expect(chooseEnclosing('a+b', {symbols: ['+', '*']})).toBe('*')
    expect(chooseEnclosing('a.*b.*c', {symbols: ['.*', 'x']})).toBe('x')
  })
  test('replacement tokens in delimiters stay literal', () => {
    expect(addEnclosing('a$&b', {symbols: '$&'})).toBe(String.raw`$&a\$&b$&`)
    expect(addEnclosing('a$$b', {symbols: '$$'})).toBe(String.raw`$$a\$$b$$`)
    expect(escapeOccurrences('a$$b', '$$')).toBe(String.raw`a\$$b`)
  })
})
test('public exports contain only the default factory and named built-in escapers', () => {
  expect(Object.keys(escapers).toSorted()).toEqual([
    'default',
    'escapeBash',
    'escapeJavascriptString',
    'escapeJsonString',
    'escapePowershell',
    'escapePowershellString',
    'escapePythonString',
    'escapeRustString',
    'escapeXmlAttribute',
    'escapeYamlString',
  ])
})
