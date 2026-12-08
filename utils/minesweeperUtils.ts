import { Board, Cell } from '../types/minesweeperTypes'

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

const encodeBase62 = (num: number): string => {
  if (num === 0) return BASE62[0]
  let encoded = ''
  while (num > 0) {
    encoded = BASE62[num % 62] + encoded
    num = Math.floor(num / 62)
  }
  return encoded
}

const decodeBase62 = (str: string): number => {
  return str.split('').reduce((acc, char) => acc * 62 + BASE62.indexOf(char), 0)
}

export const ROWS = 9
export const COLS = 9
export const MINES = 10
export const MINE_PENALTY = 10

export const createBoard = (rows: number, cols: number, mines: number, seed?: string): Board => {
  console.log(`Creating board with rows: ${rows}, cols: ${cols}, mines: ${mines}, seed: ${seed}`)
  const totalCells = rows * cols
  mines = Math.min(mines, totalCells - 1)
  let board: Board = Array(rows).fill(null).map(() =>
    Array(cols).fill(null).map(() => ({
      isMine: false,
      isRevealed: false,
      isFlagged: false,
      neighborMines: 0,
    }))
  )

  let minePositions: number[]

  if (seed && validateSeed(seed)) {
    minePositions = parseSeed(seed.split('T')[0])
  } else {
    minePositions = generateRandomMinePositions(totalCells, mines)
  }

  console.log('Mine positions:', minePositions)

  minePositions.forEach(pos => {
    const row = Math.floor(pos / cols)
    const col = pos % cols
    board[row][col].isMine = true
  })

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      board[row][col].neighborMines = countNeighborMines(board, row, col)
    }
  }

  return board
}

const countNeighborMines = (board: Board, row: number, col: number): number => {
  let count = 0
  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      if (r === 0 && c === 0) continue
      const newRow = row + r
      const newCol = col + c
      if (newRow >= 0 && newRow < board.length && newCol >= 0 && newCol < board[0].length) {
        if (board[newRow][newCol].isMine) count++
      }
    }
  }
  return count
}

export const revealCell = (board: Board, row: number, col: number): Board => {
  if (board[row][col].isRevealed || board[row][col].isFlagged) return board

  const newBoard = board.map(row => [...row])
  newBoard[row][col].isRevealed = true

  if (newBoard[row][col].neighborMines === 0) {
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        const newRow = row + r
        const newCol = col + c
        if (newRow >= 0 && newRow < board.length && newCol >= 0 && newCol < board[0].length) {
          revealCell(newBoard, newRow, newCol)
        }
      }
    }
  }

  return newBoard
}

export const checkWin = (board: Board): boolean => {
  return board.every(row => row.every(cell => cell.isRevealed || cell.isMine));
}

export const generateSeed = (rows: number, cols: number, mines: number, time?: number): string => {
  const totalCells = rows * cols
  mines = Math.min(mines, totalCells - 1)
  const minePositions = generateRandomMinePositions(totalCells, mines)
  const boardSeed = encodeSeed(rows, cols, mines, minePositions)
  return time !== undefined ? `${boardSeed}T${encodeBase62(time)}` : boardSeed
}

export const appendTimeToSeed = (seed: string, time: number): string => {
  const [boardSeed] = seed.split('T')
  return `${boardSeed}T${encodeBase62(time)}`
}

const generateRandomMinePositions = (totalCells: number, mines: number): number[] => {
  const positions: number[] = []
  while (positions.length < mines) {
    const pos = Math.floor(Math.random() * totalCells)
    if (!positions.includes(pos)) {
      positions.push(pos)
    }
  }
  return positions.sort((a, b) => a - b)
}

const encodeSeed = (rows: number, cols: number, mines: number, minePositions: number[]): string => {
  const boardInfo = encodeBase62(rows) + encodeBase62(cols) + encodeBase62(mines)
  const encodedPositions = minePositions.map(pos => encodeBase62(pos).padStart(2, '0')).join('')
  return boardInfo + encodedPositions
}

export const parseSeed = (seed: string): number[] => {
  if (seed.includes(',')) {
    // Handle old seed format
    return parseOldSeedFormat(seed)
  }

  const rows = decodeBase62(seed.charAt(0))
  const cols = decodeBase62(seed.charAt(1))
  const mines = decodeBase62(seed.charAt(2))
  const minePositions: number[] = []

  for (let i = 3; i < seed.length; i += 2) {
    const pos = decodeBase62(seed.substr(i, 2))
    minePositions.push(pos)
  }

  if (minePositions.length !== mines) {
    console.error(`Invalid number of mines in seed. Expected: ${mines}, Found: ${minePositions.length}`)
    throw new Error('Invalid number of mines in seed')
  }

  return minePositions
}

const parseOldSeedFormat = (seed: string): number[] => {
  const parts = seed.split(',')
  if (parts.length < 4) {
    throw new Error('Invalid seed format')
  }

  const mines = parseInt(parts[2], 10)
  const minePositions = parts.slice(3).map(pos => parseInt(pos, 10))

  if (isNaN(mines) || minePositions.some(isNaN)) {
    throw new Error('Invalid seed format')
  }

  if (minePositions.length !== mines) {
    throw new Error('Invalid number of mines in seed')
  }

  return minePositions
}

export const extractTimeFromSeed = (seed: string): number | null => {
  const timePart = seed.split('T')[1]
  if (!timePart) return null
  return decodeBase62(timePart)
}

export const extractBoardSeed = (seed: string): string => {
  return seed.split('T')[0];
};

export const validateSeed = (seed: string): boolean => {
  try {
    const [boardSeed] = seed.split('T')
    const rows = decodeBase62(boardSeed.charAt(0))
    const cols = decodeBase62(boardSeed.charAt(1))
    const mines = decodeBase62(boardSeed.charAt(2))
    const minePositions = parseSeed(boardSeed)
    
    return (
      rows === ROWS &&
      cols === COLS &&
      mines === MINES &&
      minePositions.length === mines &&
      minePositions.every(pos => pos < rows * cols)
    )
  } catch (error) {
    console.error('Seed validation error:', error)
    return false
  }
}

