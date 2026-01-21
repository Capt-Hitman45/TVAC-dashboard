import React, { useEffect, useState, useRef } from "react";

const StarsSpaceBG = () => {
  const [stars, setStars] = useState([]);
  const [fallingStars, setFallingStars] = useState([]);
  const [comets, setComets] = useState([]);
  const containerRef = useRef(null);
  const animationRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  // Check if mobile for performance
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Initialize stars EXACTLY like in Stars.jsx
  useEffect(() => {
    console.log("✨ Stars effect triggered!");
    const createStars = () => {
      const newStars = [];
      for (let i = 0; i < 150; i++) {
        newStars.push({
          id: `star-${i}`,
          top: Math.random() * 100 + "vh",
          left: Math.random() * 100 + "vw",
          animationDelay: Math.random() * 2 + "s",
        });
      }
      setStars(newStars);
    };

    const createFallingStars = () => {
      const newFallingStars = [];
      for (let i = 0; i < 5; i++) {
        newFallingStars.push({
          id: `falling-${i}`,
          top: Math.random() * 50 + "vh",
          left: Math.random() * 100 + "vw",
          animationDuration: Math.random() * 3 + 2 + "s",
          animationDelay: Math.random() * 5 + "s",
        });
      }
      setFallingStars(newFallingStars);
    };

    const createComets = () => {
      const newComets = [];
      for (let i = 0; i < 3; i++) {
        newComets.push({
          id: `comet-${i}`,
          top: Math.random() * 80 + "vh",
          left: Math.random() * 100 + "vw",
          animationDuration: Math.random() * 5 + 3 + "s",
          animationDelay: Math.random() * 10 + "s",
        });
      }
      setComets(newComets);
    };

    createStars();
    createFallingStars();
    createComets();
  }, []);

  // Use canvas for static stars background (performance)
  useEffect(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (containerRef.current && ctx) {
      canvas.width = containerRef.current.clientWidth;
      canvas.height = containerRef.current.clientHeight;
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      containerRef.current.appendChild(canvas);

      // Draw background gradient
      const drawBackground = () => {
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#000010');
        gradient.addColorStop(0.25, '#000033');
        gradient.addColorStop(0.5, '#000022');
        gradient.addColorStop(0.75, '#000033');
        gradient.addColorStop(1, '#000010');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      };

      drawBackground();

      // Handle resize
      const handleResize = () => {
        canvas.width = containerRef.current.clientWidth;
        canvas.height = containerRef.current.clientHeight;
        drawBackground();
      };

      window.addEventListener('resize', handleResize);

      // Cleanup
      return () => {
        window.removeEventListener('resize', handleResize);
        if (containerRef.current && canvas.parentNode === containerRef.current) {
          containerRef.current.removeChild(canvas);
        }
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
      };
    }
  }, []);

  return (
    <div ref={containerRef} className="stars-space-bg-container">
      {/* Nebulae - kept from original */}
      {!isMobile && (
        <>
          {[...Array(4)].map((_, i) => (
            <div
              key={`nebula-${i}`}
              className="nebula"
              style={{
                top: `${Math.random() * 80 + 10}%`,
                left: `${Math.random() * 80 + 10}%`,
                width: `${Math.random() * 300 + 150}px`,
                height: `${Math.random() * 200 + 100}px`,
                animationDelay: `${Math.random() * 10}s`,
                animationDuration: `${Math.random() * 30 + 20}s`,
                backgroundColor: i % 2 === 0 ? 'rgba(102, 0, 204, 0.1)' : 'rgba(0, 102, 204, 0.08)',
              }}
            />
          ))}

          {/* Satellite glints */}
          <div className="satellite-glint" style={{ top: '15%', left: '10%', animationDelay: '2s' }} />
          <div className="satellite-glint" style={{ top: '40%', left: '85%', animationDelay: '7s' }} />
        </>
      )}

      {/* Stars EXACTLY like in Stars.jsx */}
      <div className="stars-container">
        {/* Twinkling Stars */}
        {stars.map((star, index) => (
          <div
            key={index}
            className="star"
            style={{
              top: star.top,
              left: star.left,
              animationDelay: star.animationDelay,
            }}
          />
        ))}

        {/* Falling Stars */}
        {fallingStars.map((fallingStar, index) => (
          <div
            key={index}
            className="falling-star"
            style={{
              top: fallingStar.top,
              left: fallingStar.left,
              animationDuration: fallingStar.animationDuration,
              animationDelay: fallingStar.animationDelay,
            }}
          />
        ))}

        {/* Comets */}
        {comets.map((comet, index) => (
          <div
            key={index}
            className="comet"
            style={{
              top: comet.top,
              left: comet.left,
              animationDuration: comet.animationDuration,
              animationDelay: comet.animationDelay,
            }}
          />
        ))}
      </div>

      <style jsx>{`
        .stars-space-bg-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 0;
          overflow: hidden;
          background: #000010;
        }

        /* Nebulae */
        .nebula {
          position: absolute;
          border-radius: 50%;
          filter: blur(40px);
          opacity: 0.5;
          animation: floatNebula ease-in-out infinite alternate;
          mix-blend-mode: screen;
          pointer-events: none;
        }

        @keyframes floatNebula {
          0% {
            transform: translate(0, 0) scale(1);
            opacity: 0.3;
          }
          100% {
            transform: translate(50px, 25px) scale(1.1);
            opacity: 0.6;
          }
        }

        /* Satellite glints */
        .satellite-glint {
          position: absolute;
          width: 3px;
          height: 3px;
          background-color: white;
          border-radius: 50%;
          opacity: 0;
          box-shadow: 0 0 8px rgba(255, 255, 255, 0.9);
          animation: satelliteOrbit 20s linear infinite;
          pointer-events: none;
        }

        @keyframes satelliteOrbit {
          0% {
            transform: translate(0, 0);
            opacity: 0;
          }
          5% {
            opacity: 1;
          }
          95% {
            opacity: 1;
          }
          100% {
            transform: translate(calc(90vw - 50px), calc(90vh - 50px));
            opacity: 0;
          }
        }

        /* Stars Container - EXACTLY like your Stars.jsx CSS */
        .stars-container {
          position: fixed;
          inset: 0;
          z-index: 1;
          background: transparent;
          overflow: hidden;
          pointer-events: none;
        }

        /* Star - EXACTLY like your CSS */
        .star {
          position: absolute;
          width: 2px;
          height: 2px;
          background: white;
          border-radius: 50%;
          animation: twinkle 2s infinite;
        }

        /* Falling Stars - EXACTLY like your CSS */
        .falling-star {
          position: absolute;
          width: 2px;
          height: 10px;
          background-color: white;
          opacity: 0.8;
          transform: rotate(-30deg);
          animation: fall linear infinite;
        }

        /* Comets - EXACTLY like your CSS */
        .comet {
          position: absolute;
          width: 45px;
          height: 9px;
          background: linear-gradient(to right, white, transparent);
          border-radius: 50%;
          opacity: 0.8;
          animation: comet linear infinite;
        }

        /* Animations - EXACTLY like your CSS */
        @keyframes twinkle {
          0%, 100% {
            opacity: 0;
          }
          50% {
            opacity: 1;
          }
        }

        @keyframes fall {
          0% {
            transform: translateY(0) translateX(0) rotate(-30deg);
            opacity: 1;
          }
          100% {
            transform: translateY(300px) translateX(-50px) rotate(-30deg);
            opacity: 0;
          }
        }

        @keyframes comet {
          0% {
            transform: translateX(0) translateY(0);
            opacity: 1;
          }
          100% {
            transform: translateX(-400px) translateY(100px);
            opacity: 0;
          }
        }

        /* Performance optimizations */
        @media (prefers-reduced-motion: reduce) {
          .nebula,
          .satellite-glint,
          .star,
          .falling-star,
          .comet {
            animation: none !important;
          }
        }

        /* Mobile optimizations */
        @media (max-width: 768px) {
          .nebula {
            filter: blur(20px) !important;
            display: none;
          }
          
          .satellite-glint {
            display: none;
          }
        }
      `}</style>
    </div>
  );
};

export default StarsSpaceBG;