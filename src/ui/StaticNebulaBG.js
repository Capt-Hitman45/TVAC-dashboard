import React from 'react';

const StaticNebulaBG = () => {
  // Create inline styles for the stars
  const starStyles = Array.from({ length: 200 }).map((_, i) => {
    const size = Math.random() * 2 + 0.5;
    const opacity = Math.random() * 0.8 + 0.2;
    const animationDuration = Math.random() * 3 + 2;
    const animationDelay = Math.random() * 2;
    
    return {
      position: 'absolute',
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      width: `${size}px`,
      height: `${size}px`,
      backgroundColor: 'white',
      borderRadius: '50%',
      opacity: opacity,
      animation: `twinkle ${animationDuration}s infinite alternate`,
      animationDelay: `${animationDelay}s`
    };
  });

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-black">
      {/* Static nebula background - CSS only, no video */}
      <div 
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(circle at 20% 50%, rgba(41, 196, 255, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(198, 118, 221, 0.15) 0%, transparent 40%),
            radial-gradient(circle at 40% 80%, rgba(76, 110, 245, 0.1) 0%, transparent 50%),
            linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)
          `
        }}
      >
        {/* Stars */}
        {starStyles.map((style, i) => (
          <div key={i} style={style} />
        ))}
      </div>
      
      {/* Subtle glow effects */}
      <div 
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl"
        style={{ 
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.4) 0%, transparent 70%)' 
        }}
      />
      <div 
        className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl"
        style={{ 
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.4) 0%, transparent 70%)' 
        }}
      />
    </div>
  );
};

export default StaticNebulaBG;