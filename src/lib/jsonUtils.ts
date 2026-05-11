export function extractJson(raw: string): string {
  const start = raw.indexOf('{')
  if (start === -1) return raw.trim()
  let depth = 0
  let inString = false
  let escape = false
  for (let i = start; i < raw.length; i++) {
    const ch = raw[i]
    if (escape) { escape = false; continue }
    if (ch === '\\' && inString) { escape = true; continue }
    if (ch === '"') { inString = !inString; continue }
    if (inString) continue
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return raw.slice(start, i + 1)
    }
  }
  return raw.slice(start)
}

export function repairJson(raw: string): string {
  let s = extractJson(raw)

  // Remove single-line JS comments (// ...)
  s = s.replace(/\/\/[^\n\r"]*/g, '')

  // Remove trailing commas before } or ]
  s = s.replace(/,(\s*[}\]])/g, '$1')

  // Quote unquoted object keys: handles { key: or , key: patterns
  // Only matches bare identifiers (letters/digits/_) that are followed by :
  // Skips keys already inside quotes by checking the preceding char
  s = s.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)(\s*:)/g, (_match, prefix, key, colon) => {
    // If the key is already part of a quoted string we won't see this pattern,
    // so it's safe to quote it
    return `${prefix}"${key}"${colon}`
  })

  // Replace bare undefined with null
  s = s.replace(/:\s*undefined\b/g, ': null')

  return s
}
