// src/components/TankPressureGauge.js
import React, { useState, useEffect } from 'react';

const TankPressureGauge = ({ 
  dbName,
  collection,
  updateInterval = 2000
}) => {
  const [pressure, setPressure] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const fetchPressureData = async () => {
    if (!dbName || !collection) return;
    
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/telemetry/pressure/latest?dbName=${encodeURIComponent(dbName)}&collection=${encodeURIComponent(collection)}&parameter=Tank%20pressure`
      );
      
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const data = await response.json();
      
      if (data.success && data.data) {
        const newValue = parseFloat(data.data.value);
        if (!isNaN(newValue)) {
          setPressure(newValue);
          setError(null);
        }
      }
    } catch (err) {
      console.error('Error fetching pressure:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (!dbName || !collection) return;
    
    // Initial fetch
    fetchPressureData();
    
    // Set up interval
    const intervalId = setInterval(fetchPressureData, updateInterval);
    
    return () => {
      clearInterval(intervalId);
    };
  }, [dbName, collection, updateInterval]);
  
  // Calculate needle angle (-135° to +135°)
  const percentage = Math.max(0, Math.min(1, pressure / 200));
  const angle = -135 + (percentage * 270);
  
  // Determine color based on pressure
  const getPressureColor = () => {
    if (pressure >= 180) return '#ff0000';
    if (pressure >= 150) return '#ff9800';
    return '#4caf50';
  };
  
  const gaugeColor = getPressureColor();
  
  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-gray-400">Loading Tank Pressure...</div>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center p-8 rounded-xl border border-red-500/50 bg-red-900/20">
          <div className="text-red-400 text-xl mb-2">⚠️</div>
          <div className="text-red-300">Error loading pressure</div>
          <div className="text-red-400 text-sm mt-2">{error}</div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="flex justify-center">
      {/* Single Container with Gauge */}
      <div className="relative w-full max-w-md">
        {/* Gauge Title */}
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-cyan-300 inline-flex items-center gap-2">
            <span className="animate-pulse">⚡</span> 
            Live Tank Pressure
            <span className="animate-pulse">⚡</span>
          </h2>
          <div className="text-sm text-gray-400 mt-1">
            {dbName} • {collection}
          </div>
        </div>
        
        {/* Main Gauge Container */}
        <div className="relative bg-gradient-to-br from-gray-900/90 to-gray-800/90 
                      border border-cyan-500/30 rounded-2xl p-6 
                      shadow-2xl shadow-cyan-500/10">
          
          {/* The Gauge */}
          <div className="relative mx-auto" style={{ width: '320px', height: '320px' }}>
            <svg width="320" height="320" viewBox="0 0 320 320" className="mx-auto">
              {/* Gauge Background */}
              <circle cx="160" cy="160" r="150" fill="rgba(26, 26, 46, 0.8)" stroke="#333" strokeWidth="2" />
              
              {/* Colored Arc */}
              <path
                d="M 60,160 A 100,100 0 0,1 260,160"
                fill="none"
                stroke="url(#pressureGradient)"
                strokeWidth="22"
                strokeLinecap="round"
              />
              
              <defs>
                <linearGradient id="pressureGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#00ff00" />
                  <stop offset="75%" stopColor="#ffff00" />
                  <stop offset="90%" stopColor="#ff9900" />
                  <stop offset="100%" stopColor="#ff0000" />
                </linearGradient>
              </defs>
              
              {/* Tick Marks with Numbers */}
              {Array.from({ length: 11 }).map((_, i) => {
                const tickAngle = -135 + (i * 27);
                const rad = tickAngle * (Math.PI / 180);
                const isMajor = i % 2 === 0;
                const tickLength = isMajor ? 18 : 10;
                const value = i * 20;
                
                return (
                  <g key={i}>
                    {/* Tick Line */}
                    <line
                      x1={160 + Math.cos(rad) * 120}
                      y1={160 + Math.sin(rad) * 120}
                      x2={160 + Math.cos(rad) * (120 + tickLength)}
                      y2={160 + Math.sin(rad) * (120 + tickLength)}
                      stroke="#fff"
                      strokeWidth={isMajor ? 4 : 2}
                      opacity="0.8"
                    />
                    
                    {/* Numbers */}
                    {isMajor && (
                      <text
                        x={160 + Math.cos(rad) * 155}
                        y={160 + Math.sin(rad) * 155}
                        textAnchor="middle"
                        fill="#fff"
                        fontSize="16"
                        fontWeight="bold"
                        opacity="0.9"
                      >
                        {value}
                      </text>
                    )}
                  </g>
                );
              })}
              
              {/* Needle */}
              <g transform={`rotate(${angle}, 160, 160)`}>
                {/* Needle Shaft */}
                <line
                  x1="160"
                  y1="160"
                  x2="260"
                  y2="160"
                  stroke={gaugeColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                  filter="drop-shadow(0 0 8px rgba(255,255,255,0.3))"
                />
                
                {/* Needle Center */}
                <circle cx="160" cy="160" r="12" fill={gaugeColor} stroke="#000" strokeWidth="2" />
                <circle cx="160" cy="160" r="6" fill="#fff" />
              </g>
              
              {/* Center Display */}
              <circle cx="160" cy="160" r="50" fill="rgba(0,0,0,0.6)" stroke={gaugeColor} strokeWidth="3" />
              
              {/* Pressure Value */}
              <text 
                x="160" 
                y="150" 
                textAnchor="middle" 
                fill="#fff" 
                fontSize="32" 
                fontWeight="bold"
                className="font-mono"
              >
                {pressure.toFixed(2)}
              </text>
              
              {/* Unit */}
              <text 
                x="160" 
                y="180" 
                textAnchor="middle" 
                fill="#aaa" 
                fontSize="18"
              >
                bar
              </text>
            </svg>
            
            {/* Live Indicator */}
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-300">LIVE</span>
            </div>
          </div>
          
          {/* Status Bars Below Gauge */}
          <div className="mt-8 grid grid-cols-3 gap-4">
            <div className={`text-center p-3 rounded-xl border ${pressure < 150 ? 'border-green-500/50 bg-green-900/30' : 'border-gray-700/50 bg-gray-800/20'}`}>
              <div className="text-sm text-green-300">Normal</div>
              <div className="text-lg font-bold text-white">0-150 bar</div>
            </div>
            
            <div className={`text-center p-3 rounded-xl border ${pressure >= 150 && pressure < 180 ? 'border-yellow-500/50 bg-yellow-900/30' : 'border-gray-700/50 bg-gray-800/20'}`}>
              <div className="text-sm text-yellow-300">Warning</div>
              <div className="text-lg font-bold text-white">150-180 bar</div>
            </div>
            
            <div className={`text-center p-3 rounded-xl border ${pressure >= 180 ? 'border-red-500/50 bg-red-900/30' : 'border-gray-700/50 bg-gray-800/20'}`}>
              <div className="text-sm text-red-300">Critical</div>
              <div className="text-lg font-bold text-white">180-200 bar</div>
            </div>
          </div>
          
          {/* Update Info */}
          <div className="text-center mt-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-900/30 border border-cyan-500/30">
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-cyan-300">Updating every 2 seconds</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TankPressureGauge;