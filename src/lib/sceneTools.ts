export const DEFAULT_PALETTE: Record<string, string> = {
  "#": "#444444",
  ".": "#1a1a1a",
  "@": "#55ff55",
  "^": "#55aa55",
  "~": "#5555ff",
  "+": "#ffaa00",
  "!": "#ff5555",
  "M": "#ff55ff",
  "?": "#55ffff",
  " ": "transparent",
}

export const TOOL_DEFINITIONS = [
  {
    name: "set_background",
    description: "Fill scene background",
    input_schema: {
      type: "object",
      properties: {
        preset: {
          type: "string",
          enum: ["night_forest", "dungeon", "tavern_interior", "town_day", "cave", "castle", "mountain_pass", "swamp"],
        },
      },
      required: ["preset"],
    },
  },
  {
    name: "place_building",
    description: "Place a building",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
        label: { type: "string" },
        style: { type: "string", enum: ["medieval", "ruin", "grand"] },
      },
      required: ["col", "row", "label"],
    },
  },
  {
    name: "place_wall",
    description: "Draw a wall segment",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
        length: { type: "number" },
        direction: { type: "string", enum: ["h", "v"] },
      },
      required: ["col", "row", "length", "direction"],
    },
  },
  {
    name: "place_door",
    description: "Place a door",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
        open: { type: "boolean" },
      },
      required: ["col", "row"],
    },
  },
  {
    name: "place_tree",
    description: "Place a tree",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
        style: { type: "string", enum: ["oak", "pine", "dead"] },
      },
      required: ["col", "row"],
    },
  },
  {
    name: "place_water",
    description: "Place water",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
        width: { type: "number" },
        style: { type: "string", enum: ["river", "lake", "puddle"] },
      },
      required: ["col", "row", "width"],
    },
  },
  {
    name: "place_mountain",
    description: "Place mountains in background",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        width: { type: "number" },
      },
      required: ["col", "width"],
    },
  },
  {
    name: "place_player",
    description: "Place the player character",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
      },
      required: ["col", "row"],
    },
  },
  {
    name: "place_npc",
    description: "Place an NPC",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
        label: { type: "string" },
        mood: { type: "string", enum: ["neutral", "friendly", "hostile"] },
      },
      required: ["col", "row", "label"],
    },
  },
  {
    name: "place_enemy",
    description: "Place an enemy",
    input_schema: {
      type: "object",
      properties: {
        col: { type: "number" },
        row: { type: "number" },
        type: { type: "string", enum: ["goblin", "dragon", "guard", "wolf", "bandit"] },
      },
      required: ["col", "row", "type"],
    },
  },
  {
    name: "set_atmosphere",
    description: "Set scene atmosphere",
    input_schema: {
      type: "object",
      properties: {
        mood: { type: "string", enum: ["dim", "bright", "danger", "magical", "foggy"] },
      },
      required: ["mood"],
    },
  },
]

function set(grid: string[][], row: number, col: number, char: string) {
  if (row >= 0 && row < 12 && col >= 0 && col < 20) grid[row][col] = char
}

function fillGrid(grid: string[][], char: string) {
  for (let r = 0; r < 12; r++)
    for (let c = 0; c < 20; c++)
      grid[r][c] = char
}

function borderedRoom(grid: string[][]) {
  fillGrid(grid, ".")
  for (let c = 0; c < 20; c++) { grid[0][c] = "#"; grid[11][c] = "#" }
  for (let r = 0; r < 12; r++) { grid[r][0] = "#"; grid[r][19] = "#" }
}

export function applyToolCall(grid: string[][], toolName: string, params: Record<string, unknown>): void {
  switch (toolName) {
    case "set_background": {
      const preset = params.preset as string
      switch (preset) {
        case "dungeon":
        case "tavern_interior":
        case "castle":
          borderedRoom(grid)
          break
        case "night_forest": {
          fillGrid(grid, ".")
          // Scatter trees at deterministic offsets
          const treePositions = [
            [1,2],[1,7],[1,12],[1,17],
            [3,4],[3,9],[3,14],
            [5,1],[5,6],[5,11],[5,16],
            [7,3],[7,8],[7,13],
            [9,5],[9,10],[9,15],
          ]
          for (const [r, c] of treePositions) set(grid, r, c, "^")
          break
        }
        case "mountain_pass":
          fillGrid(grid, ".")
          for (let c = 0; c < 20; c++) { grid[0][c] = "^"; grid[1][c] = "^" }
          break
        case "swamp":
          fillGrid(grid, ".")
          for (let r = 0; r < 12; r++)
            for (let c = 0; c < 20; c++)
              if ((r + c) % 3 === 0) grid[r][c] = "~"
          break
        case "cave":
          borderedRoom(grid)
          // Add interior rock clusters
          for (const [r, c] of [[2,5],[2,6],[4,14],[4,15],[6,2],[6,3],[8,10],[8,11]])
            set(grid, r, c, "#")
          break
        default:
          fillGrid(grid, ".")
      }
      break
    }

    case "place_building": {
      const col = params.col as number
      const row = params.row as number
      const label = (params.label as string) ?? ""
      const w = Math.max(label.length + 2, 5)
      // Top wall
      for (let c = 0; c < w; c++) set(grid, row, col + c, "#")
      // Middle: side walls + label
      set(grid, row + 1, col, "#")
      for (let c = 0; c < label.length; c++) set(grid, row + 1, col + 1 + c, label[c])
      set(grid, row + 1, col + w - 1, "#")
      // Bottom wall
      for (let c = 0; c < w; c++) set(grid, row + 2, col + c, "#")
      break
    }

    case "place_wall": {
      const col = params.col as number
      const row = params.row as number
      const length = (params.length as number) ?? 1
      const direction = params.direction as string
      if (direction === "h") {
        for (let i = 0; i < length; i++) set(grid, row, col + i, "#")
      } else {
        for (let i = 0; i < length; i++) set(grid, row + i, col, "#")
      }
      break
    }

    case "place_door":
      set(grid, params.row as number, params.col as number, "+")
      break

    case "place_tree":
      set(grid, params.row as number, params.col as number, "^")
      break

    case "place_water": {
      const col = params.col as number
      const row = params.row as number
      const width = (params.width as number) ?? 1
      for (let i = 0; i < width; i++) set(grid, row, col + i, "~")
      break
    }

    case "place_mountain": {
      const col = params.col as number
      const width = (params.width as number) ?? 4
      // Row 0: /\ peaks in groups of 4
      for (let i = 0; i < width; i += 4) {
        set(grid, 0, col + i,     " ")
        set(grid, 0, col + i + 1, "/")
        set(grid, 0, col + i + 2, "\\")
        set(grid, 0, col + i + 3, " ")
      }
      // Row 1: /  \ sides
      for (let i = 0; i < width; i += 4) {
        set(grid, 1, col + i,     "/")
        set(grid, 1, col + i + 1, " ")
        set(grid, 1, col + i + 2, " ")
        set(grid, 1, col + i + 3, "\\")
      }
      // Row 2: base
      for (let i = 0; i < width; i++) set(grid, 2, col + i, "#")
      break
    }

    case "place_player":
      set(grid, params.row as number, params.col as number, "@")
      break

    case "place_npc": {
      const label = (params.label as string) ?? "?"
      set(grid, params.row as number, params.col as number, label[0].toUpperCase())
      break
    }

    case "place_enemy":
      set(grid, params.row as number, params.col as number, "!")
      break

    case "set_atmosphere":
      // No-op — handled by CSS via atmosphere prop
      break
  }
}
