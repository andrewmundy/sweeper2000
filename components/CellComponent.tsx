import React, { useState, useRef, useCallback } from 'react'
import { Cell } from '../types/minesweeperTypes'
import { styles } from '../styles/minesweeperStyles'

const HOLD_DURATION = 350

interface CellComponentProps {
  cell: Cell
  onInteraction: (action: 'reveal' | 'flag') => void
  gameOver: boolean
}

export function CellComponent({ cell, onInteraction, gameOver }: CellComponentProps) {
  const [isHolding, setIsHolding] = useState(false);
  const [flagAnimationKey, setFlagAnimationKey] = useState(0)
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [touchStartTime, setTouchStartTime] = useState<number | null>(null);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); // Prevent default touch behavior
    setIsHolding(true);
    setTouchStartTime(Date.now());
    longPressTimeoutRef.current = setTimeout(() => {
      onInteraction('flag');
      setFlagAnimationKey(prev => prev + 1);
    }, HOLD_DURATION);
  }, [onInteraction]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); // Prevent default touch behavior
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }
    if (isHolding && touchStartTime && Date.now() - touchStartTime < HOLD_DURATION) {
      onInteraction('reveal');
    }
    setIsHolding(false);
    setTouchStartTime(null);
  }, [onInteraction, touchStartTime, isHolding]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); // Prevent default touch behavior
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }
    setIsHolding(false);
    setTouchStartTime(null);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    if (!cell.isRevealed) {
      onInteraction('flag');
      setFlagAnimationKey(prev => prev + 1);
    }
  }, [cell.isRevealed, onInteraction]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0 && !cell.isRevealed) {
      setIsHolding(true);
      holdTimerRef.current = setTimeout(() => {
        onInteraction('flag');
        setFlagAnimationKey(prev => prev + 1);
      }, HOLD_DURATION);
    }
  }, [cell.isRevealed, onInteraction]);

  const handleMouseUp = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }
    setIsHolding(false);
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }
    setIsHolding(false);
  }, []);

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    if (!isHolding && !touchStartTime) {
      if (e.button === 2 && !cell.isRevealed) {
        onInteraction('flag');
        setFlagAnimationKey(prev => prev + 1);
      } else if (e.button === 0) {
        onInteraction('reveal');
      }
    }
  }, [cell.isRevealed, onInteraction, isHolding, touchStartTime]);

  let cellStyle = { ...styles.cell }

  if (cell.isRevealed) {
    cellStyle = { ...cellStyle, ...styles.cellRevealed }
    if (cell.isMine) {
      // Only apply red background if the bomb was revealed by the user during gameplay
      if (!cell.isFlagged && !gameOver) {
        cellStyle = { ...cellStyle, ...styles.cellMine }
      }
    } else if (cell.neighborMines > 0) {
      cellStyle = { ...cellStyle, ...styles[`cellNeighbor${cell.neighborMines}` as keyof typeof styles] }
    }
  }

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: '100%',
    }}>
      <button
        style={{
          ...cellStyle,
          ...(cell.isRevealed && !cell.isMine ? {
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: '#808080',
          } : {
            borderWidth: '4px',
            borderStyle: 'outset',
            borderTopColor: '#ffffff',
            borderLeftColor: '#ffffff',
            borderBottomColor: '#808080',
            borderRightColor: '#808080',
          }),
          ...(cell.isRevealed && cell.isMine && !cell.isFlagged ? { backgroundColor: '#ff0000' } : {}),
          fontFamily: '"Roboto Mono", monospace',
          fontSize: '22px',
          fontWeight: 700,
          userSelect: 'none',
          WebkitUserSelect: 'none',
          MozUserSelect: 'none',
          msUserSelect: 'none',
          width: '100%',
          height: '100%',
          padding: 0,
          margin: 0,
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchMove}
        onContextMenu={handleContextMenu}
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        <span style={{ 
          position: 'relative', 
          zIndex: 0, 
          opacity: cell.isMine && cell.isFlagged ? 0.7 : 1 
        }}>
          {cell.isRevealed ? (
            cell.isMine ? (gameOver || cell.isFlagged ? '💣' : '💥') : (cell.neighborMines > 0 ? cell.neighborMines.toString() : '')
          ) : (
            cell.isFlagged || (cell.isMine && gameOver) ? '🚩' : ''
          )}
        </span>
      </button>
      {(cell.isFlagged || (cell.isMine && !cell.isRevealed && gameOver)) && (
        <div
          key={flagAnimationKey}
          style={{
            position: 'absolute',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            animation: cell.isFlagged ? 'flagAnimation 0.3s ease-out' : 'none',
            fontSize: '28px',
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          <span style={{ lineHeight: 1 }}>🚩</span>
        </div>
      )}
      <style jsx>{`
        @keyframes flagAnimation {
          0% {
            font-size: 132px;
            opacity: 0.5;
          }
          100% {
            font-size: 28px;
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}

