// src/components/visualization/Sidebar.js
import React, { useState, useEffect } from 'react';
import { StatusBulb, colors, getStorageKey } from './ChartUtils';
import ButtonTooltip from "../components/ButtonTooltip";

const Sidebar = ({
  databases,
  collections,
  selectedDb,
  setSelectedDb,
  selectedCollection,
  setSelectedCollection,
  isLiveModeActive,
  startLiveMode,
  stopLiveMode,
  toggleAutoSave,
  autoSaveEnabled,
  nextAutoSaveTime,
  saveAllPlotsToWord,
  navigate,
  fetchCollectionData,
  loading,
  parameters,
  plotGroups,
  currentData,
  liveStartTime,
  connectionStatus,
  isStreaming,
  liveDataStore,
  lastSavedTime,
  onStartTutorial
}) => {
  const [tankPressure, setTankPressure] = useState(0);
  const [pressureLoading, setPressureLoading] = useState(false);

  // Fetch tank pressure data
  const fetchTankPressure = async () => {
    if (!selectedDb || !selectedCollection || !isLiveModeActive) {
      setTankPressure(0);
      return;
    }

    try {
      setPressureLoading(true);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/telemetry/pressure/latest?dbName=${encodeURIComponent(selectedDb)}&collection=${encodeURIComponent(selectedCollection)}&parameter=Tank%20pressure`
      );

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          const value = parseFloat(data.data.value);
          if (!isNaN(value)) {
            setTankPressure(value);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching tank pressure:', err);
    } finally {
      setPressureLoading(false);
    }
  };

  // Fetch pressure periodically in live mode
  useEffect(() => {
    if (!isLiveModeActive || !selectedDb || !selectedCollection) {
      setTankPressure(0);
      return;
    }

    // Initial fetch
    fetchTankPressure();

    // Set up interval for live updates
    const intervalId = setInterval(fetchTankPressure, 2000);

    return () => {
      clearInterval(intervalId);
    };
  }, [isLiveModeActive, selectedDb, selectedCollection]);

  // Calculate needle angle (-135° to +135°)
  const percentage = Math.max(0, Math.min(1, tankPressure / 200));
  const angle = -135 + (percentage * 270);

  // Determine color based on pressure
  const getPressureColor = () => {
    if (tankPressure >= 180) return '#ff0000';
    if (tankPressure >= 150) return '#ff9800';
    return '#4caf50';
  };

  const gaugeColor = getPressureColor();

  return (
    <div className="w-80 min-h-screen backdrop-blur-sm border-r p-5 flex flex-col"
      style={{
        background: colors.sidebar.bg,
        borderColor: colors.sidebar.border
      }}>

      {/* Top Section - Logo & Gauge */}
      <div className="mb-8">
        <div className="mb-6">
          <img
            src="/logo.png"
            alt="Logo"
            className="w-40 h-10 mb-4"
          />
        </div>

        {/* Tank Pressure Gauge in Sidebar */}
        {isLiveModeActive && selectedDb && selectedCollection && (
          <div className="mb-8 p-4 rounded-xl border"
            style={{
              borderColor: gaugeColor + '40',
              background: 'rgba(26, 26, 46, 0.8)',
              boxShadow: `0 0 15px ${gaugeColor}20`
            }}>
            <div className="text-center mb-3">
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <h3 className="text-md font-bold text-cyan-300">
                  Live Tank Pressure
                </h3>
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              </div>
              <div className="text-xs text-gray-400">
                {selectedDb}/{selectedCollection}
              </div>
            </div>

            {/* Proper Analog Clock-Style Gauge */}
            <div className="relative mx-auto" style={{ width: '220px', height: '220px' }}>
              <svg width="220" height="220" viewBox="0 0 220 220" className="mx-auto">
                {/* Gauge Background Circle */}
                <circle cx="110" cy="110" r="100" fill="rgba(20, 20, 35, 0.9)" stroke="#333" strokeWidth="2" />

                {/* Colored Arc Segment - Bars between numbers */}
                <path
                  d="M 30,110 A 80,80 0 0,1 190,110"
                  fill="none"
                  stroke="url(#sidebarGaugeGradient)"
                  strokeWidth="15"
                  strokeLinecap="butt"
                />

                <defs>
                  <linearGradient id="sidebarGaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#00ff00" />      {/* Green */}
                    <stop offset="75%" stopColor="#ffff00" />     {/* Yellow */}
                    <stop offset="90%" stopColor="#ff9900" />     {/* Orange */}
                    <stop offset="100%" stopColor="#ff0000" />    {/* Red */}
                  </linearGradient>
                </defs>

                {/* Main Tick Marks (like clock numbers) */}
                {Array.from({ length: 9 }).map((_, i) => {  // 0, 25, 50, 75, 100, 125, 150, 175, 200
                  const tickAngle = -135 + (i * 33.75); // -135° to +135°, 9 ticks
                  const rad = tickAngle * (Math.PI / 180);
                  const value = i * 25; // 0, 25, 50, 75, 100, 125, 150, 175, 200
                  const isMajor = i % 2 === 0; // 0, 50, 100, 150, 200 are major

                  return (
                    <g key={i}>
                      {/* Tick Mark Bar */}
                      <line
                        x1={110 + Math.cos(rad) * 85}
                        y1={110 + Math.sin(rad) * 85}
                        x2={110 + Math.cos(rad) * (85 + (isMajor ? 12 : 8))}
                        y2={110 + Math.sin(rad) * (85 + (isMajor ? 12 : 8))}
                        stroke="#fff"
                        strokeWidth={isMajor ? 3 : 2}
                        strokeLinecap="round"
                      />

                      {/* Numbers at major ticks */}
                      {isMajor && (
                        <text
                          x={110 + Math.cos(rad) * 110}
                          y={110 + Math.sin(rad) * 110}
                          textAnchor="middle"
                          fill="#fff"
                          fontSize="10"
                          fontWeight="bold"
                          style={{ textShadow: '0 0 3px #000' }}
                        >
                          {value}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Additional small tick marks between numbers */}
                {Array.from({ length: 33 }).map((_, i) => { // 33 small ticks
                  if (i % 4 === 0) return null; // Skip where main ticks are

                  const tickAngle = -135 + (i * 8.18); // -135° to +135°, 33 ticks
                  const rad = tickAngle * (Math.PI / 180);

                  return (
                    <line
                      key={`small-${i}`}
                      x1={110 + Math.cos(rad) * 85}
                      y1={110 + Math.sin(rad) * 85}
                      x2={110 + Math.cos(rad) * (85 + 4)}
                      y2={110 + Math.sin(rad) * (85 + 4)}
                      stroke="#aaa"
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Needle */}
                <g transform={`rotate(${angle}, 110, 110)`}>
                  {/* Needle Body */}
                  <line
                    x1="110"
                    y1="110"
                    x2="190"
                    y2="110"
                    stroke={gaugeColor}
                    strokeWidth="4"
                    strokeLinecap="round"
                    filter="drop-shadow(0 0 4px rgba(255,255,255,0.5))"
                  />

                  {/* Needle Tail */}
                  <line
                    x1="110"
                    y1="110"
                    x2="85"
                    y2="110"
                    stroke={gaugeColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.5"
                  />

                  {/* Needle Center */}
                  <circle cx="110" cy="110" r="8" fill={gaugeColor} stroke="#000" strokeWidth="1" />
                  <circle cx="110" cy="110" r="4" fill="#fff" />
                </g>

                {/* Center Value Display */}
                <circle cx="110" cy="110" r="35" fill="rgba(0, 0, 0, 0.7)" stroke={gaugeColor} strokeWidth="2" />

                {/* Pressure Value */}
                <text
                  x="110"
                  y="105"
                  textAnchor="middle"
                  fill="#fff"
                  fontSize="18"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {pressureLoading ? '...' : tankPressure.toFixed(1)}
                </text>

                {/* Unit */}
                <text
                  x="110"
                  y="125"
                  textAnchor="middle"
                  fill="#aaa"
                  fontSize="12"
                >
                  bar
                </text>
              </svg>

              {/* Live Indicator */}
              <div className="absolute top-2 right-2 flex items-center gap-1">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-gray-300 font-semibold">LIVE</span>
              </div>
            </div>
          </div>

        )}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto pr-2">
        <h2 className="text-xl font-bold mb-6"
          style={{ color: colors.sidebar.accent }}>
          Data Source
        </h2>

        {/* Databases Section */}
        <div className="mb-8">
          <label className="block text-sm font-semibold mb-3"
            style={{ color: colors.sidebar.text }}>
            Databases
          </label>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
            {databases.map((db) => (
              <button
                key={db}
                onClick={() => setSelectedDb(db)}
                data-tutorial="database-select"
                className={`w-full text-left p-3 rounded-lg border transition-all ${selectedDb === db
                  ? 'backdrop-blur-md'
                  : 'bg-gray-800/30 border-gray-600 hover:bg-gray-700/30'
                  }`}
                style={
                  selectedDb === db
                    ? {
                      background: colors.sidebar.hover,
                      borderColor: colors.sidebar.accent,
                      boxShadow: `0 0 15px ${colors.sidebar.accent}40`
                    }
                    : {}
                }
              >
                <div className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-3 ${selectedDb === db ? 'animate-pulse' : ''}`}
                    style={{ background: selectedDb === db ? colors.sidebar.accent : colors.charts.grid }}></div>
                  <span>{db}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Collections Section */}
        <div className="mb-8">
          <label className="block text-sm font-semibold mb-3"
            style={{ color: colors.sidebar.text }}>
            Collections
          </label>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
            {collections.map((col) => (
              <button
                key={col}
                onClick={() => setSelectedCollection(col)}
                data-tutorial="collection-select"
                className={`w-full text-left p-3 rounded-lg border transition-all ${selectedCollection === col
                  ? 'backdrop-blur-md'
                  : 'bg-gray-800/30 border-gray-600 hover:bg-gray-700/30'
                  }`}
                style={
                  selectedCollection === col
                    ? {
                      background: colors.sidebar.hover,
                      borderColor: colors.buttons.secondary.border,
                      boxShadow: `0 0 15px ${colors.buttons.secondary.border}40`
                    }
                    : {}
                }
              >
                <div className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-3 ${selectedCollection === col ? 'animate-pulse' : ''}`}
                    style={{ background: selectedCollection === col ? colors.buttons.secondary.border : colors.charts.grid }}></div>
                  <span className="truncate">{col}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Current Selection Card */}
        <div className="p-4 rounded-xl border mb-6"
          style={{
            borderColor: colors.sidebar.border,
            background: 'rgba(31, 41, 55, 0.5)'
          }}>
          <div className="text-sm mb-2" style={{ color: colors.sidebar.accent }}>
            Currently Viewing:
          </div>
          <div className="text-lg font-bold truncate"
            style={{ color: colors.sidebar.accent }}>
            {selectedDb || 'Select DB'}
          </div>
          <div className="text-md truncate"
            style={{ color: colors.buttons.secondary.border }}>
            {selectedCollection || 'Select Collection'}
          </div>
          <div className="text-sm mt-2" style={{
            color: isLiveModeActive ? colors.status.success : colors.plots.accent
          }}>
            Mode: {isLiveModeActive ? 'Live Streaming' : 'Historical'}
          </div>
          {isLiveModeActive && liveStartTime && (
            <div className="text-xs mt-1" style={{ color: colors.plots.accent }}>
              Started: {new Date(liveStartTime).toLocaleTimeString()}
            </div>
          )}
          {isLiveModeActive && (
            <div className="text-xs mt-1" style={{ color: colors.status.info }}>
              Streaming to: {selectedDb}/{selectedCollection}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-4 mb-8">
          {!isLiveModeActive ? (

            <ButtonTooltip text="Start real-time telemetry streaming from now">
              <button
                onClick={startLiveMode}
                data-tutorial="live-mode-btn"
                className="w-full py-3 backdrop-blur-md text-white font-semibold 
               rounded-lg hover:bg-transparent transition-all duration-300 
               flex items-center justify-center gap-2 shadow-md
               border border-green-400 neon-glow
               shadow-[0_0_10px_#10b981] hover:shadow-[0_0_18px_#10b981]"
                style={{
                  background: colors.status.success + '20',
                  borderColor: colors.status.success,
                }}
              >
                Start Live Mode
              </button>
            </ButtonTooltip>

          ) : (
            <ButtonTooltip text="Stop live streaming and return to historical mode">
              <button
                onClick={stopLiveMode}
                className="w-full py-3 backdrop-blur-md text-white font-semibold 
               rounded-lg hover:bg-transparent transition-all duration-300 
               flex items-center justify-center gap-2 shadow-md
               border border-red-400 neon-glow
               shadow-[0_0_10px_#ef4444] hover:shadow-[0_0_18px_#ef4444]"
                style={{
                  background: colors.status.error + '20',
                  borderColor: colors.status.error,
                }}
              >
                Stop Live Mode
              </button>
            </ButtonTooltip>

          )}

          <button
            onClick={() => navigate('/compare')}
            className="w-full py-3 backdrop-blur-md text-white font-semibold 
                     rounded-lg hover:bg-transparent transition-all duration-300 
                     flex items-center justify-center gap-2 shadow-md
                     border border-cyan-400 neon-glow
                     shadow-[0_0_10px_#3b82f6] hover:shadow-[0_0_18px_#3b82f6]"
            style={{
              background: colors.status.info + '20',
              borderColor: colors.status.info,
            }}
          >
            Compare Charts
          </button>

          <button
            onClick={() => navigate('/')}
            className="w-full py-3 backdrop-blur-md text-white font-semibold 
                     rounded-lg hover:bg-transparent transition-all duration-300 
                     flex items-center justify-center gap-2 shadow-md
                     border border-gray-500 nesegmentationon-glow
                     shadow-[0_0_10px_rgba(156,163,175,0.5)] hover:shadow-[0_0_18px_rgba(156,163,175,0.8)]"
            style={{
              background: 'rgba(31,41,55,0.5)',
              borderColor: '#4b5563',
            }}
          >
            ← Back to Dashboard
          </button>

          <button
            onClick={onStartTutorial}
            className="w-full py-3 rounded-xl
                     bg-gradient-to-r from-indigo-600 to-purple-700
                     hover:from-indigo-700 hover:to-purple-800
                     transition shadow-lg flex items-center justify-center gap-2"
          >
            👨‍🚀 Mission Tutorial
          </button>
        </div>

        {/* Statistics Panel */}
        <div className="p-4 rounded-xl border"
          style={{ borderColor: colors.sidebar.border }}>
          <h3 className="text-sm font-semibold mb-3"
            style={{ color: colors.sidebar.accent }}>
            Statistics
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span style={{ color: colors.headings.sub }}>Parameters:</span>
              <span style={{ color: colors.plots.accent }}>{parameters.length}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: colors.headings.sub }}>Plot Groups:</span>
              <span style={{ color: colors.buttons.secondary.border }}>{plotGroups.length}</span>
            </div>
            {isLiveModeActive && (
              <>
                <div className="flex justify-between">
                  <span style={{ color: colors.headings.sub }}>SSE Status:</span>
                  <span className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-green-500 animate-pulse' : connectionStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'}`}></div>
                    <span style={{ color: isStreaming ? colors.status.success : connectionStatus === 'connecting' ? colors.status.warning : colors.status.error }}>
                      {isStreaming ? 'Connected' : connectionStatus}
                    </span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: colors.headings.sub }}>Live Data Points:</span>
                  <span style={{ color: colors.plots.accent }}>
                    {selectedDb && selectedCollection ?
                      (liveDataStore[getStorageKey(selectedDb, selectedCollection)] || []).length : 0}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;