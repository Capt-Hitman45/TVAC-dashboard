import React, { useEffect } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './DriverTutorial.css';

const DriverTutorial = ({ isOpen, onComplete }) => {
  useEffect(() => {
    if (!isOpen) return;

    // Function to force remove black background
    const removeBlackBackground = () => {
      // Wait a bit for Driver.js to create the overlay
      setTimeout(() => {
        const overlays = document.querySelectorAll('.driver-overlay');
        overlays.forEach(overlay => {
          // Force remove all background styles
          overlay.style.background = 'none';
          overlay.style.backgroundColor = 'transparent';
          overlay.style.backgroundImage = 'none';
          
          // Apply blur effect
          overlay.style.backdropFilter = 'blur(6px)';
          overlay.style.webkitBackdropFilter = 'blur(6px)';
        });
        
        // Also remove any background divs
        const bgDivs = document.querySelectorAll('.driver-overlay > div');
        bgDivs.forEach(div => {
          if (div.classList.contains('driver-overlay-background')) {
            div.style.display = 'none';
          }
        });
      }, 100);
    };

    const driverObj = driver({
      showProgress: true,
      animate: true,
      smoothScroll: true,
      allowClose: false,
      disableActiveInteraction: false,
      overlayOpacity: 0, // Set to 0 - we'll handle it ourselves
      stagePadding: 14,
      overlayColor: 'transparent', // TRANSPARENT!
      popoverClass: 'driver-popover-game',
      nextBtnText: 'Continue',
      prevBtnText: 'Back',
      
      steps: [
        {
          element: 'body',
          popover: {
            title: '👨‍🚀 Mission Control: Welcome!',
            description: 'Welcome to Satellite Telemetry Dashboard! I\'m your mission control specialist. Let me guide you through the controls.',
            side: 'center',
            align: 'center'
          }
        },
        {
          element: '[data-tutorial="database-select"]:first-child',
          popover: {
            title: '🛰️ Step 1: Select Your Satellite',
            description: 'First, choose your satellite database here. This is like selecting which spacecraft to monitor!',
            side: 'right',
            align: 'start'
          }
        },
        {
          element: '[data-tutorial="collection-select"]:first-child',
          popover: {
            title: ' Step 2: Choose Data Stream',
            description: 'Now pick the data collection. Think of this as selecting which telemetry stream to analyze.',
            side: 'right',
            align: 'start'
          }
        },
        {
          element: '[data-tutorial="live-mode-btn"]',
          popover: {
            title: ' Step 3: Engage Live Mode',
            description: 'Ready for REAL-TIME data? Click LIVE mode to start streaming live telemetry! 🚀',
            side: 'bottom',
            align: 'center'
          }
        },
        {
          element: '[data-tutorial="parameter-select"]',
          popover: {
            title: '📊 Step 4: Choose Parameters',
            description: 'You may click and select parameters now, or continue.',
            side: 'top',
            align: 'start'
          },
          allowInteraction: true
        },
        {
          element: '[data-tutorial="chart-container"]:first-child',
          popover: {
            title: ' Step 5: Analyze the Data',
            description: 'Each chart shows telemetry data. Hover to see details, click buttons for fullscreen or PDF reports!',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '[data-tutorial="report-btn"]:first-child',
          popover: {
            title: ' Step 6: Generate Mission Reports',
            description: 'Generate detailed PDF mission reports! All reports save to organized folders for easy access.',
            side: 'left',
            align: 'start'
          }
        },
        {
          element: 'body',
          popover: {
            title: '🎮 Mission Complete!',
            description: 'Excellent! You\'re now ready to monitor satellite telemetry. Remember: The HELP button is always available! 🚀 MISSION ACCOMPLISHED 🚀',
            side: 'center',
            align: 'center'
          }
        }
      ],
      onDestroyStarted: () => {
        if (onComplete) onComplete();
        return true;
      }
    });

    // Start tutorial
    setTimeout(() => {
      driverObj.drive();
      
      // Remove black background immediately
      removeBlackBackground();
      
      // Also run it a few more times to be sure
      setTimeout(removeBlackBackground, 300);
      setTimeout(removeBlackBackground, 500);
    }, 300);

    return () => {
      if (driverObj) {
        driverObj.destroy();
      }
    };
  }, [isOpen, onComplete]);

  return null;
};

export default DriverTutorial;