const replacements: Record<string, string> = {
  "'": String.raw`'\''`,
  '\r': String.raw`'$'\r''`,
}

export const escapeBash = (value: string) => {
  // Escape carriage returns explicitly because Git Bash can strip literal CR from source.
  return `'${value.replaceAll(/[\r']/gu, character => replacements[character])}'`
}
