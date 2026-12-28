import {describe, expect, test} from 'bun:test'
import {mkdtempDisposable} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {runInNewContext} from 'node:vm'

import {escapeBash, escapeJavascriptString, escapeJsonString, escapePowershell, escapePowershellString, escapePythonString, escapeRustString, escapeXmlAttribute, escapeYamlString} from '../src/main.ts'
import {bash, powershell, python, run, rustc} from './lib/runtime.ts'

const values = [
  '',
  ' ',
  ' leading',
  'trailing ',
  '\t',
  '\r',
  '\n',
  'a\r\nb\nc\r',
  "can't!",
  '"quoted"',
  'It\'s a "widget".',
  '‘’‚‛',
  '“”„‟',
  'ඞ😀',
  '\u{200B}',
  '$value',
  '$(1+2)',
  String.raw`a\b`,
  '`value`',
  'a,b',
  '$&',
  '$$',
]
const controls = Array.from({length: 160}, (_, index) => String.fromCodePoint(index))
const javascriptValues = [...values, ...controls, '\u{2028}', '\u{2029}', '\u{D800}', '\u{DC00}', '\0' + '7', '"\'${1 + 1}', '""\'\'`', 'ends\\']
describe('shell arguments', () => {
  test('empty arrays supply no arguments and PowerShell strings keep arrays together', () => {
    expect(escapeBash`cmd ${[]}`).toBe('cmd ')
    expect(escapePowershell`cmd ${[]}`).toBe('cmd ')
    expect(escapePowershellString`${['a', 'b']}`).toBe("'a,b'")
  })
  test('rejects NUL in Bash arguments', () => {
    expect(() => escapeBash`cmd ${['ok', 'a\0b']}`).toThrow(TypeError)
  })
  test.skipIf(!bash)('Bash preserves argument boundaries without expansion', async () => {
    const inputs = [...values, '$(printf${IFS}INJECTED)', '$HOME', 'a;b', 'a|b', 'a&b', '*.ts', '~', '{a,b}', '<(printf INJECTED)', '-n']
    const source = escapeBash`printf '%s\\0' ${inputs}`
    expect(await run([bash!, '--noprofile', '--norc', '-c', source])).toBe(`${inputs.join('\0')}\0`)
  })
  test.skipIf(!powershell)('PowerShell parses smart quotes in argument and string contexts without execution', async () => {
    const quotes = ["'", '‘', '’', '‚', '‛']
    const inputs = [
      ...values,
      'foo`$bar\'s',
      String.raw`C:\Users\jaid\test image.png`,
      ...quotes.map(quote => `safe${quote};Write-Output(123);#`),
      ...['"', '“', '”', '„', '‟'].map(quote => `it's safe${quote};Write-Output(123);#`),
      ...quotes.flatMap(left => quotes.map(right => left + right)),
    ]
    const args = escapePowershell`Capture-Arguments ${inputs}`
    const literals = inputs.map(value => escapePowershellString(value)).join(', ')
    const source = `
      $ErrorActionPreference = 'Stop'
      function Capture-Arguments { return ,$args }
      $result = @{arguments = (${args}); strings = @(${literals})}
      [Console]::Write((ConvertTo-Json -InputObject $result -Compress))
    `
    const output = await run([powershell!, '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(source, 'utf16le').toBase64()])
    expect(JSON.parse(output)).toEqual({
      arguments: inputs,
      strings: inputs,
    })
  }, 20_000)
})
test('JavaScript and Python avoid escaping quotes when another delimiter is available', () => {
  expect(escapeJavascriptString('It\'s a "widget".')).not.toContain('\\')
  expect(escapePythonString("can't")).not.toContain('\\')
})
test('JavaScript literals survive UTF-8 output and never interpolate their contents', () => {
  const source = escapeJavascriptString`({values: ${javascriptValues}, scalar: ${123}})`
  expect(runInNewContext(source.toWellFormed())).toEqual({
    values: javascriptValues,
    scalar: '123',
  })
})
test('JSON preserves control characters, lone surrogates and sparse array positions', () => {
  const sparse: Array<string> = []
  sparse[1] = 'last'
  const source = escapeJsonString`{"values": ${javascriptValues}, "sparse": ${sparse}, "empty": ${[]}}`
  expect(JSON.parse(source.toWellFormed())).toEqual({
    values: javascriptValues,
    sparse: ['undefined', 'last'],
    empty: [],
  })
})
test.skipIf(!python)('Python strings preserve NUL next to digits and escape-like text', async () => {
  const inputs = [...values, ...controls, 'a\0b', '\0' + '7', '\0ff', String.raw`\x00`, '\0\\x00']
  const literals = inputs.map(value => escapePythonString(value))
  const source = 'import ast,json,sys; print(json.dumps([ast.literal_eval(text) for text in json.load(sys.stdin)]))'
  expect(JSON.parse(await run([python!, '-X', 'utf8', '-c', source], JSON.stringify(literals)))).toEqual(inputs)
})
test.skipIf(!rustc)('Rust compiles multiline strings with CRLF, bare CR, raw-string terminators and direction controls', async () => {
  const inputs = [...values, 'a\nb', 'a\r\nb', 'a\rb\nc', '"#\n', '\u{202E}\n', '\0' + '7']
  const literals = inputs.map(value => escapeRustString(value)).join(', ')
  const source = String.raw`fn main() { print!("{}", [${literals}].join("\0")); }`
  await using folder = await mkdtempDisposable(`${tmpdir()}/escapers-`)
  const executable = `${folder.path}/roundtrip${process.platform === 'win32' ? '.exe' : ''}`
  await run([rustc!, '-', '-o', executable], source)
  expect(await run([executable])).toBe(inputs.join('\0'))
}, 35_000)
test.skipIf(!python)('XML preserves normalized whitespace and treats entities and quotes as data', async () => {
  const inputs = [...values, 'A & B', '<tag>', '&amp;', '&#xA;', 'a\tb\r\nc', '\'" injected="yes', ']]>']
  const documents = inputs.map(value => escapeXmlAttribute`<x value=${value}/>`)
  const source = 'import json,sys,xml.etree.ElementTree as ET; print(json.dumps([ET.fromstring(text).attrib for text in json.load(sys.stdin)]))'
  const output = await run([python!, '-X', 'utf8', '-c', source], JSON.stringify(documents))
  expect(JSON.parse(output)).toEqual(inputs.map(value => ({value})))
})
describe('YAML strings', () => {
  test('uses single quotes for printable text and YAML escapes for controls', () => {
    expect(escapeYamlString("can't")).toBe("'can''t'")
    expect(escapeYamlString('\0\u{7}\v\u{1B}\u{85}\u{2028}\u{2029}')).toBe(String.raw`"\0\a\v\e\N\L\P"`)
  })
  test('keeps scalars on one line and preserves their string type in mappings and sequences', () => {
    const inputs = [
      ...values,
      ...controls,
      controls.join(''),
      'hello # world',
      '#comment',
      '+123',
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
      '\u{2028}',
      '\u{2029}',
      '\u{FEFF}',
      '\u{FFFE}',
      '\u{FFFF}',
    ]
    for (const value of inputs) {
      const literal = escapeYamlString(value)
      expect(literal).not.toMatch(/[\n\r\u{85}\u{2028}\u{2029}]/u)
      expect(Bun.YAML.parse(literal)).toBe(value)
    }
    const items = [...inputs, 123, null, undefined, ['a', 'b']]
    expect(Bun.YAML.parse(escapeYamlString`{items: ${items}, empty: ${[]}}`)).toEqual({
      items: items.map(String),
      empty: [],
    })
  })
})
