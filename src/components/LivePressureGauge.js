import React, { useState, useEffect } from 'react';
import TankPressureGauge from './TankPressureGauge';
import { CircularProgress, Box } from '@mui/material';

const LivePressureGauge = ({ 
  dbName,
  collection,
  parameter = "Tank pressure",
  title = "Tank Pressure",
  updateInterval = 2000
}) => {
  const [pressure, setPressure] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const fetchPressureData = async () => {
  if (!dbName || !collection) return;
  
  try {
    const response = await fetch(
      `${process.env.REACT_APP_API_URL}/api/telemetry/pressure/latest?dbName=${encodeURIComponent(dbName)}&collection=${encodeURIComponent(collection)}&parameter=${encodeURIComponent(parameter)}`
    );
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const data = await response.json();
    
    if (data.success && data.data && data.data.value !== undefined) {
      const newValue = parseFloat(data.data.value);
      // Ensure value is within reasonable bounds
      if (!isNaN(newValue)) {
        setPressure(newValue);
        setError(null);
      } else {
        setPressure(0);
        setError('Invalid pressure value received');
      }
    } else {
      // If no data, show 0 or a default value
      setPressure(0);
    }
  } catch (err) {
    console.error('Error fetching pressure:', err);
    setError(err.message);
    setPressure(0); // Reset to 0 on error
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
  }, [dbName, collection, parameter, updateInterval]);
  
  if (error) {
    return (
      <div style={{ 
        width: 350, 
        height: 350, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: 'rgba(26, 26, 46, 0.9)',
        borderRadius: '8px',
        border: '2px solid #ff0000',
        color: '#ff0000',
        padding: '20px',
        margin: '0 auto'
      }}>
        Error: {error}
      </div>
    );
  }
  
  return (
    <TankPressureGauge
      pressure={pressure}
      title={title}
      unit="bar"
      min={0}
      max={200}
      warningThreshold={150}
      dangerThreshold={180}
      width={300}
      height={300}
      loading={loading}
    />
  );
};

export default LivePressureGauge;