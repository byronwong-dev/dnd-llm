interface ANSIMapProps {
  sceneMap: string[][]
  palette: Record<string, string>
  asciiArt: string[]
  atmosphere: 'dim' | 'bright' | 'danger' | 'magical'
}

const DEFAULT_PALETTE: Record<string, string> = {
  '#': '#444444',
  '.': '#1a1a1a',
  '~': '#1e3a5f',
  '^': '#4a4a4a',
  T: '#166534',
  '@': '#4ade80',
  '+': '#854d0e',
  '*': '#fbbf24',
}

export default function ANSIMap({ sceneMap, palette, asciiArt, atmosphere }: ANSIMapProps) {
  const mergedPalette = { ...DEFAULT_PALETTE, ...palette }

  const atmosphereBorder: Record<string, string> = {
    dim: 'border-[#333]',
    bright: 'border-[#555]',
    danger: 'atmosphere-danger border-[#7f1d1d]',
    magical: 'atmosphere-magical border-[#581c87]',
  }

  return (
    <div className={`relative border ${atmosphereBorder[atmosphere]} bg-black overflow-hidden`}>
      {/* ASCII art header */}
      {asciiArt.length > 0 && (
        <div className="px-2 pt-1 pb-0 text-center">
          {asciiArt.map((line, i) => (
            <div key={i} className="text-[#888] text-xs leading-tight whitespace-pre font-mono">
              {line}
            </div>
          ))}
        </div>
      )}

      {/* Map grid */}
      {sceneMap.length > 0 ? (
        <div className="p-1 font-mono text-xs leading-none select-none">
          {sceneMap.map((row, ri) => (
            <div key={ri} className="flex">
              {row.map((char, ci) => (
                <span
                  key={ci}
                  className="inline-block w-[1ch]"
                  style={{ color: mergedPalette[char] ?? '#555' }}
                >
                  {char}
                </span>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="p-4 text-[#333] font-mono text-xs text-center">
          [ awaiting scene... ]
        </div>
      )}
    </div>
  )
}
