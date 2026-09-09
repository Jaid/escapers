const needsEscaping = /[\u0000-\u001F\u007F-\u009F\u2028\u2029\uFEFF\uFFFE\uFFFF]/u
const replacements: Record<string, string | undefined> = {
  '\\': '\\\\',
  '"': String.raw`\"`,
  '\0': String.raw`\0`,
  '\u0007': String.raw`\a`,
  '\b': String.raw`\b`,
  '\t': String.raw`\t`,
  '\n': String.raw`\n`,
  '\v': String.raw`\v`,
  '\f': String.raw`\f`,
  '\r': String.raw`\r`,
  '\u001B': String.raw`\e`,
  '\u0085': String.raw`\N`,
  '\u2028': String.raw`\L`,
  '\u2029': String.raw`\P`,
}

export const escapeYamlString = (value: string) => {
  if (!needsEscaping.test(value)) {
    return `'${value.replaceAll("'", "''")}'`
  }
  // Only double-quoted YAML scalars can preserve controls and line breaks using escapes.
  const escaped = value.replaceAll(/[\u0000-\u001F"\\\u007F-\u009F\u2028\u2029\uFEFF\uFFFE\uFFFF]/gu, character => {
    const replacement = replacements[character]
    if (replacement !== undefined) {
      return replacement
    }
    const codePoint = character.codePointAt(0)!
    const hex = codePoint.toString(16)
    return codePoint <= 0xFF ? String.raw`\x` + hex.padStart(2, '0') : String.raw`\u` + hex.padStart(4, '0')
  })
  return `"${escaped}"`
}
