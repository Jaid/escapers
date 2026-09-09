import {escapeBash as escapeBashInternal} from './escaper/bash/index.ts'
import {escapeJavascriptString as escapeJavascriptStringInternal} from './escaper/javascriptString/index.ts'
import {escapeJsonString as escapeJsonStringInternal} from './escaper/jsonString/index.ts'
import {escapePowershell as escapePowershellInternal} from './escaper/powershell/index.ts'
import {escapePowershellString as escapePowershellStringInternal} from './escaper/powershellString/index.ts'
import {escapePythonString as escapePythonStringInternal} from './escaper/pythonString/index.ts'
import {escapeRustString as escapeRustStringInternal} from './escaper/rustString/index.ts'
import {escapeXmlAttribute as escapeXmlAttributeInternal} from './escaper/xmlAttribute/index.ts'
import {escapeYamlString as escapeYamlStringInternal} from './escaper/yamlString/index.ts'
import createEscaper from './lib/createEscaper.ts'

const joinArguments = (items: Array<string>) => items.join(' ')
const encloseArray = (items: Array<string>) => `[${items.join(', ')}]`

export default createEscaper

/** Escapes one Bash argument or substitutions in trusted Bash syntax. */
export const escapeBash = createEscaper(escapeBashInternal, joinArguments)

/** Escapes one PowerShell argument or substitutions in trusted PowerShell syntax. */
export const escapePowershell = createEscaper(escapePowershellInternal, joinArguments)

/** Escapes one PowerShell string literal or substitutions in trusted PowerShell syntax. */
export const escapePowershellString = createEscaper(escapePowershellStringInternal)

/** Escapes one XML attribute value or substitutions in trusted XML syntax. */
export const escapeXmlAttribute = createEscaper(escapeXmlAttributeInternal)

/** Escapes one YAML string scalar or substitutions in trusted YAML syntax. */
export const escapeYamlString = createEscaper(escapeYamlStringInternal, encloseArray)

/** Escapes one Rust string literal or substitutions in trusted Rust syntax. */
export const escapeRustString = createEscaper(escapeRustStringInternal)

/** Escapes one JavaScript string literal or substitutions in trusted JavaScript syntax. */
export const escapeJavascriptString = createEscaper(escapeJavascriptStringInternal, encloseArray)

/** Escapes one Python string literal or substitutions in trusted Python syntax. */
export const escapePythonString = createEscaper(escapePythonStringInternal)

/** Escapes one JSON string literal or substitutions in trusted JSON syntax. */
export const escapeJsonString = createEscaper(escapeJsonStringInternal, encloseArray)
