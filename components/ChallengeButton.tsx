import React from 'react'

interface ChallengeButtonProps {
  challengeTime: number | null
  isChallenger: boolean
  challengeButtonText: string
  handleChallenge: () => void
}

export function ChallengeButton({ challengeTime, isChallenger, challengeButtonText, handleChallenge }: ChallengeButtonProps) {
  if (challengeTime !== null && !isChallenger) {
    return (
      <div style={{
        padding: '8px 16px',
        fontSize: '14px',
        backgroundColor: '#c0c0c0',
        borderWidth: '2px',
        borderStyle: 'inset',
        borderTopColor: '#808080',
        borderLeftColor: '#808080',
        borderBottomColor: '#ffffff',
        borderRightColor: '#ffffff',
      }}>
        Try to beat {challengeTime} seconds
      </div>
    )
  }

  return (
    <button
      onClick={(event) => {
        handleChallenge();
        const button = event.currentTarget;
        button.style.animation = 'buttonPress 0.3s ease-in-out';
        setTimeout(() => {
          button.style.animation = '';
        }, 300);
      }}
      style={{
        padding: '8px 16px',
        fontSize: '14px',
        backgroundColor: '#c0c0c0',
        borderWidth: '2px',
        borderStyle: 'outset',
        borderTopColor: '#ffffff',
        borderLeftColor: '#ffffff',
        borderBottomColor: '#808080',
        borderRightColor: '#808080',
        cursor: 'pointer',
        transition: 'all 0.1s',
      }}
    >
      {challengeButtonText}
    </button>
  )
}
