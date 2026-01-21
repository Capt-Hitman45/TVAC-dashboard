import React, { useEffect, useState, useCallback } from 'react';

const BooleanStatusSignal = ({ 
  parameter, 
  data, 
  isLiveModeActive,
  isStreaming,
  lastUpdateTime 
}) => {
  const [currentStatus, setCurrentStatus] = useState('UNKNOWN');
  const [statusHistory, setStatusHistory] = useState([]);
  const [pulse, setPulse] = useState(false);

  // Get status color
  const getStatusColor = (status) => {
    const statusLower = String(status).toLowerCase();
    
    switch(statusLower) {
      case 'on':
      case 'true':
      case 'active':
      case 'enabled':
        return '#10B981'; // Green
      
      case 'off':
      case 'false':
      case 'inactive':
      case 'disabled':
        return '#EF4444'; // Red
      
      case 'boot':
      case 'booting':
      case 'starting':
      case 'init':
        return '#F59E0B'; // Yellow/Orange
      
      case 'standby':
      case 'waiting':
      case 'idle':
        return '#3B82F6'; // Blue
      
      case 'error':
      case 'failed':
      case 'critical':
        return '#DC2626'; // Dark Red
      
      default:
        return '#6B7280'; // Gray
    }
  };

  // Get status text
  const getStatusText = (status) => {
    const statusLower = String(status).toLowerCase();
    
    switch(statusLower) {
      case 'on':
      case 'true':
        return 'ON';
      
      case 'off':
      case 'false':
        return 'OFF';
      
      case 'boot':
      case 'booting':
        return 'BOOT';
      
      default:
        return status.toUpperCase();
    }
  };

  // Update status from data
  const updateStatus = useCallback(() => {
    if (!data || data.length === 0) {
      setCurrentStatus('NO DATA');
      return;
    }

    // Get the latest data point
    const latestData = [...data].sort((a, b) => b.timestamp - a.timestamp)[0];
    
    if (latestData) {
      const statusValue = latestData.boolean_value || 
                         latestData.status || 
                         latestData.state || 
                         'UNKNOWN';
      
      setCurrentStatus(statusValue);
      
      // Add to history
      setStatusHistory(prev => {
        const newHistory = [...prev, {
          timestamp: latestData.timestamp,
          status: statusValue,
          date: latestData.date
        }].slice(-10); // Keep last 10 status changes
        
        return newHistory;
      });
      
      // Trigger pulse animation for live updates
      if (isLiveModeActive) {
        setPulse(true);
        setTimeout(() => setPulse(false), 1000);
      }
    }
  }, [data, isLiveModeActive]);

  // Update status when data changes
  useEffect(() => {
    updateStatus();
  }, [data, updateStatus]);

  // Auto-refresh pulse for live mode
  useEffect(() => {
    if (isLiveModeActive && isStreaming) {
      const interval = setInterval(() => {
        setPulse(true);
        setTimeout(() => setPulse(false), 500);
      }, 5000); // Pulse every 5 seconds to show live activity
      
      return () => clearInterval(interval);
    }
  }, [isLiveModeActive, isStreaming]);

  const statusColor = getStatusColor(currentStatus);
  const statusText = getStatusText(currentStatus);
  const latestHistory = statusHistory[statusHistory.length - 1];

  return (
    <div className="w-full h-full p-6 rounded-2xl backdrop-blur-sm border"
         style={{
           background: 'rgba(31, 41, 55, 0.7)',
           borderColor: 'rgba(75, 85, 99, 0.5)'
         }}>
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-bold text-white">{parameter}</h3>
          <p className="text-sm text-gray-300 mt-1">Status Monitor</p>
        </div>
        
        {isLiveModeActive && (
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
            <span className="text-sm text-gray-300">LIVE</span>
          </div>
        )}
      </div>

      {/* Main Signal Indicator */}
      <div className="flex flex-col items-center mb-8">
        {/* Signal Lights Container */}
        <div className="relative mb-4">
          {/* Signal Body */}
          <div className="w-32 h-48 bg-gray-800 rounded-lg flex flex-col items-center justify-around py-6"
               style={{
                 boxShadow: '0 10px 25px rgba(0,0,0,0.3)'
               }}>
            
            {/* Red Light (OFF) */}
            <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
              currentStatus.toLowerCase().includes('off') || 
              currentStatus.toLowerCase().includes('false') ? 'opacity-100' : 'opacity-30'
            }`}
                 style={{
                   background: currentStatus.toLowerCase().includes('off') || 
                              currentStatus.toLowerCase().includes('false') 
                     ? '#EF4444' 
                     : '#7F1D1D',
                   boxShadow: currentStatus.toLowerCase().includes('off') || 
                             currentStatus.toLowerCase().includes('false')
                     ? '0 0 20px #EF4444, inset 0 0 10px rgba(255,255,255,0.2)'
                     : 'none'
                 }}>
              <span className="text-white font-bold text-xs">OFF</span>
            </div>
            
            {/* Yellow Light (BOOT) */}
            <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
              currentStatus.toLowerCase().includes('boot') || 
              currentStatus.toLowerCase().includes('starting') ||
              currentStatus.toLowerCase().includes('init')
                ? 'opacity-100' 
                : 'opacity-30'
            }`}
                 style={{
                   background: currentStatus.toLowerCase().includes('boot') || 
                              currentStatus.toLowerCase().includes('starting') ||
                              currentStatus.toLowerCase().includes('init')
                     ? '#F59E0B' 
                     : '#92400E',
                   boxShadow: currentStatus.toLowerCase().includes('boot') || 
                             currentStatus.toLowerCase().includes('starting') ||
                             currentStatus.toLowerCase().includes('init')
                     ? '0 0 20px #F59E0B, inset 0 0 10px rgba(255,255,255,0.2)'
                     : 'none'
                 }}>
              <span className="text-white font-bold text-xs">BOOT</span>
            </div>
            
            {/* Green Light (ON) */}
            <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
              currentStatus.toLowerCase().includes('on') || 
              currentStatus.toLowerCase().includes('true') ||
              currentStatus.toLowerCase().includes('active')
                ? 'opacity-100' 
                : 'opacity-30'
            }`}
                 style={{
                   background: currentStatus.toLowerCase().includes('on') || 
                              currentStatus.toLowerCase().includes('true') ||
                              currentStatus.toLowerCase().includes('active')
                     ? '#10B981' 
                     : '#065F46',
                   boxShadow: currentStatus.toLowerCase().includes('on') || 
                             currentStatus.toLowerCase().includes('true') ||
                             currentStatus.toLowerCase().includes('active')
                     ? '0 0 20px #10B981, inset 0 0 10px rgba(255,255,255,0.2)'
                     : 'none'
                 }}>
              <span className="text-white font-bold text-xs">ON</span>
            </div>
          </div>
          
          {/* Signal Stand */}
          <div className="w-6 h-12 bg-gray-700 mx-auto"></div>
        </div>

        {/* Current Status Display */}
        <div className={`text-center p-4 rounded-xl transition-all duration-300 ${
          pulse ? 'scale-105' : 'scale-100'
        }`}
             style={{
               background: `rgba(${parseInt(statusColor.slice(1, 3), 16)}, ${parseInt(statusColor.slice(3, 5), 16)}, ${parseInt(statusColor.slice(5, 7), 16)}, 0.2)`,
               border: `2px solid ${statusColor}`,
               boxShadow: `0 0 20px ${statusColor}40`
             }}>
          <div className="text-2xl font-bold mb-1" style={{ color: statusColor }}>
            {statusText}
          </div>
          {latestHistory && (
            <div className="text-sm text-gray-300">
              Since: {new Date(latestHistory.timestamp).toLocaleTimeString()}
            </div>
          )}
        </div>
      </div>

      {/* Status History */}
      <div className="mt-6">
        <h4 className="text-sm font-semibold text-gray-300 mb-3">Recent Status History</h4>
        <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
          {statusHistory.length > 0 ? (
            [...statusHistory].reverse().map((item, index) => (
              <div key={index} 
                   className="flex items-center justify-between p-3 rounded-lg"
                   style={{
                     background: 'rgba(55, 65, 81, 0.5)'
                   }}>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full"
                       style={{ background: getStatusColor(item.status) }}></div>
                  <span className="text-white font-medium">
                    {getStatusText(item.status)}
                  </span>
                </div>
                <div className="text-xs text-gray-400">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-4 text-gray-400 text-sm">
              No status history available
            </div>
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="mt-6 pt-4 border-t border-gray-700">
        <div className="flex justify-between text-xs text-gray-400">
          <div>
            <span className="text-gray-300">Updates: </span>
            {statusHistory.length}
          </div>
          <div>
            {lastUpdateTime && (
              <>
                <span className="text-gray-300">Last: </span>
                {lastUpdateTime.toLocaleTimeString()}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BooleanStatusSignal;