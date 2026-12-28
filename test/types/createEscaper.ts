import createEscaper, {escapeBash} from '../../src/main.ts'

const escape = createEscaper(value => {
  value satisfies string
  return `<${value}>`
}, items => {
  items satisfies Array<string>
  return items.join(' ')
})
escape satisfies typeof escapeBash
escapeBash satisfies ReturnType<typeof createEscaper>
escape('hello') satisfies string
escape`${123} ${null} ${undefined} ${['a', 'b']}` satisfies string
// @ts-expect-error TS2554 A scalar encoder is required.
createEscaper()
// @ts-expect-error TS2345 The encoder must accept strings.
createEscaper((value: number) => value.toFixed(0))
// @ts-expect-error TS2322 The encoder must return a string synchronously.
createEscaper(async value => value)
// @ts-expect-error TS2345 The array formatter must return a string.
createEscaper(value => value, items => items)
// @ts-expect-error TS2555 Direct calls require an argument.
escape()
// @ts-expect-error TS2769 Arrays are only valid as substitutions.
escape(['a', 'b'])
// @ts-expect-error TS2345 Direct calls do not accept extra arguments.
escape('hello', 'extra')
// @ts-expect-error TS2769 Built-in direct calls require strings.
escapeBash(123)
