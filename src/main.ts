import {escapeBash as escapeBashInternal} from './escaper/bash/index.ts'
import {escapeJavascriptString as escapeJavascriptStringInternal} from './escaper/javascriptString/index.ts'
import {escapeJsonString as escapeJsonStringInternal} from './escaper/jsonString/index.ts'
import {escapePowershell as escapePowershellInternal} from './escaper/powershell/index.ts'
import {escapePowershellString as escapePowershellStringInternal} from './escaper/powershellString/index.ts'
import {escapePythonString as escapePythonStringInternal} from './escaper/pythonString/index.ts'
import {escapeRustString as escapeRustStringInternal} from './escaper/rustString/index.ts'
import {escapeXmlAttribute as escapeXmlAttributeInternal} from './escaper/xmlAttribute/index.ts'
import {escapeYamlString as escapeYamlStringInternal} from './escaper/yamlString/index.ts'

function createTemplateEscaper(internalEscapeFunction: (value: string) => string, finalizeArray?: (escapedItems: Array<string>) => string) {
  return function (stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
    if (Array.isArray(stringsOrValue) && 'raw' in stringsOrValue) {
      const strings = stringsOrValue as TemplateStringsArray
      let result = strings[0]
      for (const [i, value] of values.entries()) {
        if (finalizeArray && Array.isArray(value)) {
          const escapedItems = value.map(item => internalEscapeFunction(String(item)))
          result += finalizeArray(escapedItems)
        } else {
          result += internalEscapeFunction(String(value))
        }
        result += strings[i + 1]
      }
      return result
    }
    return internalEscapeFunction(stringsOrValue as string)
  }
}
const escapeBashTemplate = createTemplateEscaper(escapeBashInternal, array => array.join(' '))
const escapePowershellTemplate = createTemplateEscaper(escapePowershellInternal, array => array.join(' '))
const escapePowershellStringTemplate = createTemplateEscaper(escapePowershellStringInternal)
const escapeXmlAttributeTemplate = createTemplateEscaper(escapeXmlAttributeInternal)
const escapeYamlStringTemplate = createTemplateEscaper(escapeYamlStringInternal, array => `[${array.join(', ')}]`)
const escapeRustStringTemplate = createTemplateEscaper(escapeRustStringInternal)
const escapeJavascriptStringTemplate = createTemplateEscaper(escapeJavascriptStringInternal, array => `[${array.join(', ')}]`)
const escapePythonStringTemplate = createTemplateEscaper(escapePythonStringInternal)
const escapeJsonStringTemplate = createTemplateEscaper(escapeJsonStringInternal, array => `[${array.join(', ')}]`)

export function escapeBash(value: string): string
// - example.sh.hbs
// ```bash
// cat {{escapeBash value}}
// ```
export function escapeBash(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapeBash(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapeBashTemplate(stringsOrValue, ...values)
}
export function escapePowershell(value: string): string
// - example.ps1.hbs
// ```powershell
// Get-Content {{escapePowershell value}}
// ```
export function escapePowershell(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapePowershell(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapePowershellTemplate(stringsOrValue, ...values)
}
export function escapePowershellString(value: string): string
// - example.ps1.hbs
// ```powershell
// $text = {{escapePowershellString value}}
// ```
export function escapePowershellString(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapePowershellString(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapePowershellStringTemplate(stringsOrValue, ...values)
}
export function escapeXmlAttribute(value: string): string
// - example.xml.hbs
// ```
// <element attribute={{escapeXmlAttribute value}} />
// ```
export function escapeXmlAttribute(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapeXmlAttribute(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapeXmlAttributeTemplate(stringsOrValue, ...values)
}
export function escapeYamlString(value: string): string
// - example.yml.hbs
// ```
// url: {{escapeYamlString value}}
// ```
export function escapeYamlString(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapeYamlString(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapeYamlStringTemplate(stringsOrValue, ...values)
}
export function escapeRustString(value: string): string
// - example.rs.hbs
// ```rust
// fn main() {
//   let text = {{escapeRustString value}};
// }
// ```
export function escapeRustString(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapeRustString(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapeRustStringTemplate(stringsOrValue, ...values)
}
export function escapeJavascriptString(value: string): string
// - example.ts.hbs
// ```ts
// const text = {{escapeJavascriptString value}}
// ```
export function escapeJavascriptString(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapeJavascriptString(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapeJavascriptStringTemplate(stringsOrValue, ...values)
}
export function escapePythonString(value: string): string
// - example.py.hbs
// ```python
// text = {{escapePythonString value}}
// ```
export function escapePythonString(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapePythonString(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapePythonStringTemplate(stringsOrValue, ...values)
}
export function escapeJsonString(value: string): string
// - example.json.hbs
// ```json
// {
//   "text": {{escapeJsonString value}}
// }
// ```
export function escapeJsonString(strings: TemplateStringsArray, ...values: Array<unknown>): string
export function escapeJsonString(stringsOrValue: TemplateStringsArray | string, ...values: Array<unknown>): string {
  return escapeJsonStringTemplate(stringsOrValue, ...values)
}
