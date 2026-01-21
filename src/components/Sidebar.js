// src/components/visualization/Sidebar.js
import React from 'react';
import { StatusBulb, colors, getStorageKey } from './ChartUtils';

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
  return (
    <div className="w-80 min-h-screen backdrop-blur-sm border-r p-5"
      style={{
        background: colors.sidebar.bg,
        borderColor: colors.sidebar.border
      }}>
      <div className="sticky top-24">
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
        <div className="space-y-4">
          {!isLiveModeActive ? (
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
          ) : (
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
          )}
          
          
          {nextAutoSaveTime && (
            <div className="text-xs text-center" style={{ color: colors.plots.accent }}>
              Next save: {nextAutoSaveTime.toLocaleTimeString()}
            </div>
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
             border border-gray-500 neon-glow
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
  className="mt-auto mx-4 mb-4 px-4 py-3 rounded-xl
             bg-gradient-to-r from-indigo-600 to-purple-700
             hover:from-indigo-700 hover:to-purple-800
             transition shadow-lg flex items-center gap-2"
>
  👨‍🚀 Mission Tutorial
</button>

        </div>
        
        {/* Statistics Panel */}
        <div className="mt-6 p-4 rounded-xl border"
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
                {autoSaveEnabled && lastSavedTime && (
                  <div className="flex justify-between">
                    <span style={{ color: colors.headings.sub }}>Last Saved:</span>
                    <span style={{ color: colors.status.info }}>
                      {lastSavedTime.toLocaleTimeString()}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;