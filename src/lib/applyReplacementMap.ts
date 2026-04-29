export const applyReplacementMap = (input: string, replacements: Map<string, string> | Record<string, string>) => {
  let result = input
  if (replacements instanceof Map) {
    for (const [key, value] of replacements) {
      result = result.replaceAll(key, value)
    }
  } else {
    for (const [key, value] of Object.entries(replacements)) {
      result = result.replaceAll(key, value)
    }
  }
  return result
}
