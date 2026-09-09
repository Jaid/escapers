type Escaper = (needle: RegExp | string, iterationIndex: number, stringIndex: number) => string

export const escapeOccurrences = (haystack: string, needle: RegExp | string, escapeWith: Escaper | string = '\\') => {
  if (typeof escapeWith === 'string') {
    if (typeof needle === 'string') {
      return haystack.replaceAll(needle, () => escapeWith + needle)
    }
    return haystack.replaceAll(needle, match => escapeWith + match)
  }
  const parts = haystack.split(needle)
  if (parts.length === 1) {
    return haystack
  }
  let currentIndex = 0
  const partsEscaped = [] as Array<string>
  for (let i = 0; i < parts.length - 1; i++) {
    const partBefore = parts[i]
    partsEscaped.push(partBefore)
    currentIndex += partBefore.length
    const returnValue = escapeWith(needle, i, currentIndex)
    partsEscaped.push(returnValue)
    currentIndex += 0 // TODO Find a way to do it for string needles as well as RegExp needles
  }
  return partsEscaped.join('') + parts.at(-1)
}
