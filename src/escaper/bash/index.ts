const replacements: Record<string, string> = {
  "'": String.raw`'\''`,
  '\r': String.raw`'$'\r''`,
}

export const escapeBash = (value: string) => {
  if (value.includes('\0')) {
    throw new TypeError('Bash arguments cannot contain NUL.')
  }
  // Git Bash can strip literal carriage returns from source.
  return `'${value.replaceAll(/[\r']/gu, character => replacements[character]!)}'`
}
