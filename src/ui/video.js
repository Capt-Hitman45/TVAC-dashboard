import React, { useEffect, useRef, useState } from "react";

const StarsVideoBG = () => {
  const videoRef = useRef(null);
  const playOverlayRef = useRef(null);
  const [stars, setStars] = useState([]);
  const [fallingStars, setFallingStars] = useState([]);
  const [comets, setComets] = useState([]);

  // Initialize stars EXACTLY like in Stars.jsx
  useEffect(() => {
    console.log("✨ Stars effect triggered!");
    const createStars = () => {
      const newStars = [];
      for (let i = 0; i < 150; i++) {
        newStars.push({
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

  // Video handling
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(e => {
        console.log("Video autoplay failed:", e);
        if (playOverlayRef.current) {
          playOverlayRef.current.style.display = 'flex';
        }
      });
    }

    return () => {
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };
  }, []);

  const handlePlayVideo = () => {
    if (videoRef.current) {
      videoRef.current.play().then(() => {
        const playOverlay = document.getElementById('play-overlay');
        if (playOverlay) {
          playOverlay.style.display = 'none';
        }
      }).catch(e => {
        console.log("Manual play failed:", e);
      });
    }
  };

  return (
    <div className="stars-video-bg-container">
      {/* Video Background */}
      <div className="video-background">
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="space-video"
        >
          <source src="/Space_globe.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        
        {/* Video overlay for better star visibility */}
        <div className="video-overlay"></div>
        
        {/* Play button overlay */}
        <div 
          id="play-overlay" 
          ref={playOverlayRef}
          className="play-overlay" 
          onClick={handlePlayVideo}
          style={{ display: 'none' }}
        >
          <div className="play-button">
            <svg width="60" height="60" viewBox="0 0 60 60">
              <circle cx="30" cy="30" r="28" fill="rgba(255,255,255,0.1)" stroke="white" strokeWidth="2"/>
              <polygon points="22,18 22,42 42,30" fill="white"/>
            </svg>
            <p className="play-text">Click to play background video</p>
          </div>
        </div>
      </div>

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

      {/* Styled Components */}
      <style>{`
        .stars-video-bg-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 0;
          overflow: hidden;
        }

        /* Video Background */
        .video-background {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
        }

        .space-video {
          position: absolute;
          top: 50%;
          left: 50%;
          min-width: 100%;
          min-height: 100%;
          width: auto;
          height: auto;
          transform: translate(-50%, -50%);
          object-fit: cover;
          filter: brightness(0.4) contrast(1);
        }

        .video-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.4);
          pointer-events: none;
        }

        /* Play button overlay */
        .play-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(2px);
          pointer-events: auto;
          cursor: pointer;
          z-index: 10;
          transition: all 0.3s ease;
        }

        .play-overlay:hover {
          background: rgba(0, 0, 0, 0.7);
        }

        .play-button {
          text-align: center;
          animation: pulsePlay 2s infinite;
        }

        .play-text {
          margin-top: 15px;
          color: white;
          font-size: 14px;
          opacity: 0.9;
        }

        @keyframes pulsePlay {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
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
          width: 3px;
          height: 3px;
          background: white;
          border-radius: 50%;
          animation: twinkle 2s infinite;
        }

        /* Falling Stars - EXACTLY like your CSS */
        .falling-star {
          position: absolute;
          width: 2.2px;
          height: 12px;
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

        /* Responsive */
        @media (max-width: 768px) {
          .play-button svg {
            width: 40px;
            height: 40px;
          }
          
          .play-text {
            font-size: 12px;
          }
        }

        /* Performance optimizations */
        @media (prefers-reduced-motion: reduce) {
          .play-button,
          .star,
          .falling-star,
          .comet {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default StarsVideoBG;