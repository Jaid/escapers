const replacements: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '"': '&quot;',
  '\t': '&#x9;',
  '\r': '&#xD;',
  '\n': '&#xA;',
}

export const escapeXmlAttribute = (value: string) => {
  return `"${value.replaceAll(/[\t\n\r"&<]/gu, character => replacements[character]!)}"`
}
