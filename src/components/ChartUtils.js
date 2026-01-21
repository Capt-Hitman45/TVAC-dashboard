// src/components/visualization/ChartUtils.js

// SSE Connection helper
export const createSSEConnection = (url) => {
  return new EventSource(url, {
    withCredentials: true
  });
};

// Status color function
export const getStatusColor = (status, isNumeric = false, value = null, thresholds = {}) => {
  if (status === null || status === undefined) {
    return '#666464ff'; // grey for really unknown
  }

  const statusStr = String(status).trim().toLowerCase();

  // ── Status keywords ────────────────────────────────────────
  if (['on', 'normal', 'good', 'ok', 'healthy'].includes(statusStr)) 
    return '#00ff00';           // green

  if (['boot', 'safe', 'initializing', 'starting', 'warmup'].includes(statusStr)) 
    return '#ffaa00';           // orange

  if (['critical', 'fault', 'error', 'fail', 'failed', 'high', 'alarm'].includes(statusStr)) 
    return '#ff0000';           // red

  if (['low', 'warning', 'under', 'below'].includes(statusStr)) 
    return '#0077ffff';         // blue

  if (['off', 'disabled', 'standby', 'sleep'].includes(statusStr)) 
    return '#9CA3AF';           // grey

  // Fallback - show we received something, but don't recognize it
  console.warn(`Unknown status value: "${status}" (original: ${status})`);
  return '#FBBF24';           // yellow = unknown but present
};

// StatusBulb component
export const StatusBulb = ({ status, isNumeric = false, value = null, thresholds = {} }) => {
  const color = getStatusColor(status, isNumeric, value, thresholds);
  if (!color || color === '#888888') {
    return (
      <div
        title="UNKNOWN / NORMAL"
        style={{
          width: 25,
          height: 25,
          borderRadius: '50%',
          background: color,
          boxShadow: `0 0 5px ${color}`,
          border: '2px solid white'
        }}
      />
    );
  }
  return (
    <div
      title={String(status).toUpperCase()}
      style={{
        width: 25,
        height: 25,
        borderRadius: '50%',
        background: color,
        boxShadow: `0 0 10px ${color}, 0 0 20px ${color}`,
        border: '2px solid white'
      }}
    />
  );
};

// Colors palette
export const colors = {
  plots: {
    primary: '#FF6B35',
    secondary: '#FF8C42',
    accent: '#F7B267',
    highlight: '#FFA500',
    dark: '#E55A00',
    light: '#FFB347',
    gold: '#FFD700',
    coral: '#FF7F50'
  },
  sidebar: {
    bg: 'rgba(17, 24, 39, 0.8)',
    border: '#374151',
    text: '#E5E7EB',
    accent: '#3B82F6',
    hover: 'rgba(59, 130, 246, 0.1)'
  },
  headings: {
    main: '#FFFFFF',
    sub: '#D1D5DB',
    gradient: 'linear-gradient(90deg, #3B82F6, #8B5CF6, #EC4899)'
  },
  buttons: {
    primary: {
      bg: 'rgba(59, 130, 246, 0.2)',
      border: '#3B82F6',
      text: '#FFFFFF',
      hover: 'rgba(59, 130, 246, 0.3)',
      glow: 'rgba(59, 130, 246, 0.4)'
    },
    secondary: {
      bg: 'rgba(139, 92, 246, 0.2)',
      border: '#8B5CF6',
      text: '#FFFFFF',
      hover: 'rgba(139, 92, 246, 0.3)',
      glow: 'rgba(139, 92, 246, 0.4)'
    }
  },
  charts: {
    lineColors: [
      '#FF6B35',
      '#FF8C42',
      '#F7B267',
      '#FFA500',
      '#FF7F50',
      '#FFD700',
      '#00BFFF',
      '#9370DB'
    ],
    threshold: {
      min: '#3B82F6',
      max: '#EF4444'
    },
    grid: '#374151',
    axis: '#9CA3AF'
  },
  cards: {
    bg: 'rgba(31, 41, 55, 0.6)',
    border: 'rgba(75, 85, 99, 0.5)',
    hover: 'rgba(59, 130, 246, 0.1)'
  },
  status: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6'
  }
};

// Storage key helper
export const getStorageKey = (db, collection) => `${db}_${collection}`;