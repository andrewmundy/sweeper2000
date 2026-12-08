interface LEDDisplayProps {
  value: number
  isPenalty?: boolean
  icon?: string
}
const digitStyle = {
  backgroundColor: '#320000',
  color: '#ff0000',
  fontFamily: 'Digital, Monaco, monospace',
  fontSize: '24px',
  fontWeight: 'bold',
  width: '20px',
  height: '30px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}
export function LEDDisplay({ value, icon, isPenalty = false }: LEDDisplayProps) {
  // Ensure the value is between 0-999 and pad with zeros
  const displayValue = Math.min(999, Math.max(0, value)).toString().padStart(3, '0')

  return (
    <div style={{
      backgroundColor: '#000',
      padding: '2px 4px',
      display: 'inline-flex',
      gap: '1px',
    }}>
      {isPenalty && (
        <div style={digitStyle}>+</div>
      )}
      <div style={{fontSize:"20px", marginRight:"2px"}}>{icon}</div>
      {displayValue.split('').map((digit, index) => (
        <div
          key={index}
          style={digitStyle}
        >
          {digit}
        </div>
      ))}
    </div>
  )
}

