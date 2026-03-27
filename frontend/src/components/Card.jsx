const Card = ({ number, isRevealed, onClick, isMatched, isSelected }) => {
  return (
    <div
      onClick={onClick}
      style={{
        width: '80px',
        height: '110px',
        perspective: '600px',
        cursor: isMatched ? 'default' : 'pointer',
        flexShrink: 0,
      }}
    >
      <div style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        transformStyle: 'preserve-3d',
        transition: 'transform 0.5s ease',
        transform: isRevealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
      }}>
        {/* Card Back */}
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          borderRadius: '10px',
          background: isSelected
            ? 'linear-gradient(135deg, #1e3a5f, #2563eb)'
            : 'linear-gradient(135deg, #1a1a2e, #16213e)',
          border: isSelected ? '2px solid #3b82f6' : '2px solid #0f3460',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '28px',
          boxShadow: isSelected ? '0 0 14px rgba(59,130,246,0.6)' : 'none',
          transition: 'all 0.2s ease',
        }}>
          🂠
        </div>
        {/* Card Front */}
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          borderRadius: '10px',
          background: isMatched
            ? 'linear-gradient(135deg, #064e3b, #059669)'
            : 'linear-gradient(135deg, #f8fafc, #e2e8f0)',
          border: isMatched ? '2px solid #059669' : '2px solid #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '26px',
          fontWeight: '800',
          color: isMatched ? '#fff' : '#1e293b',
          boxShadow: isMatched ? '0 0 14px rgba(5,150,105,0.6)' : 'none',
        }}>
          {number}
        </div>
      </div>
    </div>
  );
};

export default Card;
