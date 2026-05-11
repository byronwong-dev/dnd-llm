import { DEFAULT_PALETTE } from '../../lib/sceneTools'

interface ANSIMapProps {
  sceneMap: string[][]
  palette: Record<string, string>
  asciiArt: string[]
  atmosphere: 'dim' | 'bright' | 'danger' | 'magical' | 'foggy'
}

const DEFAULT_MAP: string[][] = (() => {
  const grid: string[][] = Array.from({ length: 12 }, (_, r) =>
    Array.from({ length: 20 }, (_, c): string =>
      r === 0 || r === 11 || c === 0 || c === 19 ? '#' : '.'
    )
  )
  // Trees
  grid[2][4] = '^'; grid[2][5] = '^'
  grid[2][14] = '^'; grid[2][15] = '^'
  // Doors
  grid[4][5] = '+'; grid[7][13] = '+'
  // Merchant
  grid[9][6] = 'M'
  // Player at center
  grid[6][10] = '@'
  return grid
})()

export default function ANSIMap({ sceneMap, palette, asciiArt, atmosphere }: ANSIMapProps) {
  const mergedPalette = { ...DEFAULT_PALETTE, ...palette }

  const atmosphereClass: Record<string, string> = {
    dim: 'atmosphere-dim',
    bright: 'atmosphere-bright',
    danger: 'atmosphere-danger',
    magical: 'atmosphere-magical',
  }

  const displayMap = sceneMap.length > 0 ? sceneMap : DEFAULT_MAP

  return (
    <div className={`relative border ${atmosphereClass[atmosphere]} bg-black overflow-hidden`}>
      {asciiArt.length > 0 && (
        <div className="px-2 pt-1 pb-0 text-center">
          {asciiArt.map((line, i) => (
            <div key={i} className="text-[#888] text-xs leading-tight whitespace-pre font-mono">
              {line}
            </div>
          ))}
        </div>
      )}

      <div className="p-1 font-mono text-xs leading-none select-none">
        {displayMap.map((row, ri) => (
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
    </div>
  )
}
