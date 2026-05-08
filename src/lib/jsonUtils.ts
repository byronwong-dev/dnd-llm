export function extractJson(raw: string): string {
  const start = raw.indexOf('{')
  if (start === -1) return raw.trim()
  let depth = 0
  for (let i = start; i < raw.length; i++) {
    if (raw[i] === '{') depth++
    else if (raw[i] === '}') {
      depth--
      if (depth === 0) return raw.slice(start, i + 1)
    }
  }
  // No matching closing brace found — return everything from first {
  return raw.slice(start)
}
