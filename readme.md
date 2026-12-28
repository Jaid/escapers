# escapers

Template-tag-friendly escapers for shells, strings and markup.

## Installation

```bash
bun add escapers
```

## Usage

The package provides `createEscaper` as its default export and nine built-in escapers as named exports. Every escaper accepts a string directly or works as a template tag. The package has no runtime dependencies.

```ts
import {escapeBash, escapePowershell, escapePowershellString, escapePythonString, escapeXmlAttribute, escapeYamlString} from 'escapers'

escapeBash("can't!") // 'can'\''t!'
escapePowershellString('Don’t') // 'Don’’t'
escapePythonString('a\0b') // 'a\x00b'
escapeXmlAttribute('A & B') // "A &amp; B"
escapeYamlString('hello # world') // 'hello # world'

const files = ['notes.txt', 'draft 1.txt']
const command = escapeBash`cat -- ${files}`
// cat -- 'notes.txt' 'draft 1.txt'

const powershell = escapePowershell`Get-Content -LiteralPath ${'draft 1.txt'}`
// Get-Content -LiteralPath 'draft 1.txt'

const xml = escapeXmlAttribute`<item label=${'A & B'}/>`
// <item label="A &amp; B"/>

const yaml = escapeYamlString`items: ${['a,b', 123]}`
// items: ['a,b', '123']
```

The comments above show generated source, not the value after a shell or parser interprets it.

## Functions

| Export | Direct string result | Array substitution in a template |
| --- | --- | --- |
| `escapeBash` | One quoted Bash argument | Separate quoted arguments |
| `escapePowershell` | One quoted PowerShell argument | Separate quoted arguments |
| `escapePowershellString` | One PowerShell string literal | One string made with `String(array)` |
| `escapeXmlAttribute` | One quoted XML attribute value | One string made with `String(array)` |
| `escapeYamlString` | One quoted YAML scalar | A flow sequence of strings |
| `escapeRustString` | One Rust string literal | One string made with `String(array)` |
| `escapeJavascriptString` | One JavaScript string literal | An array of strings |
| `escapePythonString` | One Python string literal | One string made with `String(array)` |
| `escapeJsonString` | One JSON string literal | An array of strings |

Template substitutions are converted with `String(value)` before escaping. For the functions with special array handling, each element is converted separately. Sparse array slots are treated as `undefined`. Numbers, booleans, `null` and `undefined` become strings rather than retaining their original types. Nested arrays are not serialized recursively. An empty array expands to no arguments for shell tags and to `[]` for the array-producing tags.

```ts
import {escapeJavascriptString, escapeJsonString, escapeRustString} from 'escapers'

const javascript = escapeJavascriptString`const values = ${['hello', 123]}`
// const values = ['hello', '123']

const json = escapeJsonString`{"values": ${['hello', 123]}}`
// {"values": ["hello", "123"]}

const rust = escapeRustString`let text = ${'hello'};`
// let text = "hello";
```

## Custom escapers

The default export, `createEscaper(escapeValue, finalizeArray?)`, adds the same direct-call and template-tag interface to any string encoder. The first callback receives a string and returns its escaped representation, including any required quotes. The optional second callback formats an array of strings that have already been escaped.

For example, a caller such as `remote-target` can define its own POSIX-shell quoting without adopting the Bash-specific carriage-return handling of `escapeBash`:

```ts
import createEscaper from 'escapers'

const escapePosix = createEscaper(
  value => `'${value.replaceAll("'", "'\"'\"'")}'`,
  items => items.join(' '),
)

escapePosix("can't")
// 'can'"'"'t'

escapePosix`cat -- ${['notes.txt', 'draft 1.txt']}`
// cat -- 'notes.txt' 'draft 1.txt'
```

The factory only handles the function/tag interface, string conversion and array formatting. The encoder remains responsible for correctness in its target syntax. This POSIX example is not a universal shell encoder; in particular, it does not support NUL or compensate for Git Bash discarding literal carriage returns.

Without an array formatter, an array substitution goes through `String(array)` and the scalar encoder once. With a formatter, each element goes through `String(item)` and the scalar encoder separately before the formatter runs. The formatter also receives empty arrays, so it controls whether they become an empty string, `[]` or something else. Nested arrays are stringified rather than recursively formatted. Direct calls still accept only strings.

Existing escapers can also supply the scalar encoder when only array syntax needs customization:

```ts
import createEscaper, {escapePowershellString} from 'escapers'

const escapePowershellArray = createEscaper(
  escapePowershellString,
  items => `@(${items.join(', ')})`,
)

escapePowershellArray`$values = ${['Don’t', '$HOME']}`
// $values = @('Don’’t', '$HOME')
```

Both callbacks are synchronous. Their output is inserted literally, without a second escaping pass, and their errors propagate to the caller. Only substitutions are processed; trusted template text remains unchanged. Create the escaper once and reuse it. TypeScript infers both call signatures, and `ReturnType<typeof createEscaper>` can be used when an explicit escaper type is needed.

## Template boundaries

Template text is trusted syntax. The tag uses the cooked text, so JavaScript escape sequences such as `\n` are interpreted before substitutions are inserted. Invalid escape sequences throw a `SyntaxError`. Only substitutions are escaped. Each substitution must occupy a complete argument, literal or attribute value; it must not be placed inside existing quotes or used as an arbitrary source-code fragment.

```ts
const value = 'A & B'

escapeXmlAttribute`<item label=${value}/>` // Correct: the substitution supplies its own quotes.
escapeXmlAttribute`<item label="${value}"/>` // Incorrect: the surrounding quotes conflict with the generated literal.
```

Shell quoting does not stop the receiving command from treating an argument beginning with `-` as an option. Use `--` where that command supports it. Use PowerShell’s `&` call operator when invoking an escaped executable path. These functions do not protect a second shell evaluation, `cmd.exe` or Windows batch-file parsing.

JavaScript and JSON literals are not HTML escaping. Do not rely on them to make an HTML `<script>` element, a URL or another embedding context safe.

## Encoding behavior and input limits

Shell values are always quoted. Bash uses single-quoted fragments and an explicit escape for carriage returns so Git Bash does not discard them. `escapeBash` throws a `TypeError` for NUL because Bash arguments cannot contain it. PowerShell uses one shared single-quoted literal encoder that preserves and doubles ASCII and recognized typographic single quotes; double quotes, backticks and dollar signs remain literal.

XML output always uses double quotes. Ampersands, less-than signs and double quotes are escaped; tabs, carriage returns and line feeds use character references to preserve their values during XML attribute normalization. Values must contain characters allowed by XML 1.0. This encoder does not validate or remove invalid characters. Exact whitespace preservation assumes an ordinary string attribute rather than a DTD-declared tokenized attribute.

YAML output targets YAML 1.2 scalar values and flow sequences. Printable text uses single quotes, with embedded apostrophes doubled. Control characters and line endings use YAML double-quoted escapes such as `\0`, `\a`, `\r`, `\n`, `\N`, `\L` and `\P`. The output stays on one physical line and does not add a trailing newline or a block scalar. The encoder does not use JSON serialization or a YAML dependency.

JavaScript and JSON escape lone UTF-16 surrogates so the generated source survives UTF-8 encoding. JavaScript and Python choose a delimiter that minimizes escaping. JavaScript never uses backticks for values containing `${`. Python encodes NUL as `\x00` so following digits stay separate.

Rust uses raw strings for multiline values when possible. It switches to escaped strings for carriage returns, direction controls and embedded raw-string terminators (`"#`). This preserves CRLF even though Rust normalizes source line endings. Python, Rust, XML and YAML require well-formed Unicode input.

## Development

```bash
bun install --frozen-lockfile
bun run typecheck
bun run lint
bun run test
bun run build
```

Use the Bun version in `package.json`. Bundil writes the publishable ESM package and its declarations to `dist/escapers/production/`. The release workflow publishes that directory on version tags.

Integration tests use Bash (Git Bash on Windows), PowerShell 7 (`pwsh`), Python 3 and `rustc`. Missing executables cause local skips but fail CI. YAML tests use Bun’s parser and XML tests use Python’s standard-library parser.
