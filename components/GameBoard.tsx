import React from 'react'
import { Board } from '../types/minesweeperTypes'
import { CellComponent } from './CellComponent'
import { styles } from '../styles/minesweeperStyles'

interface GameBoardProps {
  board: Board
  handleCellInteraction: (row: number, col: number, action: 'reveal' | 'flag') => void
  gameWon: boolean
}

export function GameBoard({ board, handleCellInteraction, gameWon }: GameBoardProps) {
  return (
    <div style={{
      ...styles.gameGrid,
      border: '1px solid #808080',
    }}>
      {board.flat().map((cell, index) => (
        <CellComponent
          key={index}
          cell={cell}
          onInteraction={(action) => handleCellInteraction(Math.floor(index / board[0].length), index % board[0].length, action)}
          gameOver={gameWon}
        />
      ))}
    </div>
  )
}

