const needsEscaping = /[\p{Control}\u{2028}\u{2029}\u{FEFF}\u{FFFE}\u{FFFF}]/u
const replacements: Record<string, string | undefined> = {
  '\\': '\\\\',
  '"': String.raw`\"`,
  '\0': String.raw`\0`,
  '\u{7}': String.raw`\a`,
  '\b': String.raw`\b`,
  '\t': String.raw`\t`,
  '\n': String.raw`\n`,
  '\v': String.raw`\v`,
  '\f': String.raw`\f`,
  '\r': String.raw`\r`,
  '\u{1B}': String.raw`\e`,
  '\u{85}': String.raw`\N`,
  '\u{2028}': String.raw`\L`,
  '\u{2029}': String.raw`\P`,
}

export const escapeYamlString = (value: string) => {
  if (!needsEscaping.test(value)) {
    return `'${value.replaceAll("'", "''")}'`
  }
  // Only double-quoted YAML scalars can preserve controls and line breaks using escapes.
  const escaped = value.replaceAll(/[\p{Control}"\\\u{2028}\u{2029}\u{FEFF}\u{FFFE}\u{FFFF}]/gu, character => {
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
