import createEscaper, {escapeBash} from '../../src/main.ts'

// These compile-only assertions run through the project's type-check command, not Bun's test runner.
const escape = createEscaper(value => {
  value satisfies string
  return `<${value}>`
}, items => {
  items satisfies Array<string>
  return items.join(' ')
})
escape('hello') satisfies string
escape('') satisfies string
escape`literal` satisfies string
escape`${123} ${null} ${undefined} ${['a', 'b']}` satisfies string
const builtinCompatible: typeof escapeBash = escape
const customCompatible: ReturnType<typeof createEscaper> = escapeBash
builtinCompatible('hello') satisfies string
builtinCompatible`${['a', 'b']}` satisfies string
customCompatible('hello') satisfies string
customCompatible`${123}` satisfies string
// @ts-expect-error TS2554 A scalar encoder is required.
createEscaper()
// @ts-expect-error TS2345 The encoder must accept strings.
createEscaper((value: number) => value.toFixed(0))
// @ts-expect-error TS2322 The encoder must return a string.
createEscaper(value => value.length)
// @ts-expect-error TS2322 Asynchronous encoders are not supported.
createEscaper(async value => value)
// @ts-expect-error TS2345 The array formatter must return a string.
createEscaper(value => value, items => items)
// @ts-expect-error TS2345 Asynchronous array formatters are not supported.
createEscaper(value => value, async items => items.join(' '))
// @ts-expect-error TS2555 Direct calls require an argument.
escape()
// @ts-expect-error TS2769 Direct calls require a string, not a number.
escape(123)
// @ts-expect-error TS2769 Arrays are supported as template substitutions, not as direct input.
escape(['a', 'b'])
// @ts-expect-error TS2345 Direct calls do not accept extra arguments.
escape('hello', 'extra')
// @ts-expect-error TS2769 Built-in direct calls still require strings.
escapeBash(123)
