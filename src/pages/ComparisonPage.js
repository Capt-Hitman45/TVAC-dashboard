// ComparisonPage.jsx - Simple Fixed Version
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import StarsSpaceBG from '../ui/StarsSpaceBG';

import API_BASE from '../config/api';

const ComparisonPage = () => {
  const navigate = useNavigate();
  
  const [allPlotGroups, setAllPlotGroups] = useState([]);
  const [selectedCharts, setSelectedCharts] = useState([]);
  const [comparisonData, setComparisonData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedDatabases, setExpandedDatabases] = useState({});
  const [expandedCollections, setExpandedCollections] = useState({});

  const colors = {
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
        '#FF6B35', '#FF8C42', '#F7B267', '#FFA500',
        '#FF7F50', '#FFD700', '#00BFFF', '#9370DB',
        '#32CD32', '#FF1493', '#1E90FF', '#DA70D6'
      ],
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

  useEffect(() => {
    loadAllPlotGroups();
  }, []);

  useEffect(() => {
    if (selectedCharts.length > 0) {
      fetchComparisonData();
    } else {
      setComparisonData([]);
    }
  }, [selectedCharts]);

  const loadAllPlotGroups = () => {
    const saved = localStorage.getItem('allPlotGroups');
    if (saved) {
      try {
        setAllPlotGroups(JSON.parse(saved));
      } catch (e) {
        console.error('Error loading plot groups:', e);
      }
    }
  };

  const fetchComparisonData = async () => {
    setLoading(true);
    try {
      const fetchPromises = selectedCharts.map(async (chart, index) => {
        try {
          const response = await fetch(
            `${API_BASE}/api/telemetry?dbName=${chart.db}&collection=${chart.collection}&limit=500`
          );
          if (!response.ok) throw new Error(`Failed to fetch ${chart.name}`);
          
          const data = await response.json();
          
          return (data.data || []).map(item => {
            let rawValue;
            
            if (chart.dataField) {
              rawValue = item[chart.dataField] || null;
            } else if (chart.type === 'numeric') {
              rawValue = item.yValue ?? item.temperature_c ?? item.value ?? null;
            } else {
              const statusVal = item.status || item.heater_status || item.state || 'UNKNOWN';
              const strVal = String(statusVal).toLowerCase();
              if (['on', 'normal'].includes(strVal)) rawValue = 1;
              else if (['boot', 'safe'].includes(strVal)) rawValue = 2;
              else if (['off'].includes(strVal)) rawValue = 0;
              else if (['critical', 'high'].includes(strVal)) rawValue = -1;
              else if (['low'].includes(strVal)) rawValue = -0.5;
              else rawValue = 0;
            }
            
            const value = rawValue !== null ? Number(rawValue) : null;
            
            return {
              timestamp: new Date(item.parsed_time_ist || item.timestamp || Date.now()).getTime(),
              time: new Date(item.parsed_time_ist || item.timestamp || Date.now()).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              }),
              value: value
            };
          }).filter(d => d.value !== null && !isNaN(d.value));
        } catch (error) {
          console.error(`Error fetching ${chart.name}:`, error);
          return [];
        }
      });

      const allDataArrays = await Promise.all(fetchPromises);
      processComparisonData(allDataArrays);
    } catch (error) {
      console.error('Error fetching comparison data:', error);
    } finally {
      setLoading(false);
    }
  };

  const processComparisonData = (allDataArrays) => {
    const allTimestamps = new Set();
    allDataArrays.forEach(data => {
      data.forEach(d => allTimestamps.add(d.timestamp));
    });
    
    const sortedTimestamps = Array.from(allTimestamps).sort((a, b) => a - b);
    
    const combinedData = sortedTimestamps.map(timestamp => {
      const point = {
        timestamp,
        time: new Date(timestamp).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
      
      selectedCharts.forEach((chart, index) => {
        const chartData = allDataArrays[index]?.find(d => d.timestamp === timestamp);
        point[`chart_${index}`] = chartData?.value ?? null;
      });
      
      return point;
    });
    
    setComparisonData(combinedData);
  };

  const toggleChartSelection = (chart) => {
    const isSelected = selectedCharts.some(c => 
      c.id === chart.id && c.db === chart.db && c.collection === chart.collection
    );
    
    if (isSelected) {
      setSelectedCharts(prev => prev.filter(c => 
        !(c.id === chart.id && c.db === chart.db && c.collection === chart.collection)
      ));
    } else {
      if (selectedCharts.length < 6) {
        setSelectedCharts(prev => [...prev, {
          id: chart.id,
          name: chart.name,
          db: chart.db,
          collection: chart.collection,
          type: chart.type,
          dataField: chart.dataField,
          unit: chart.unit
        }]);
      } else {
        alert('Maximum 6 charts can be compared at once');
      }
    }
  };

  const removeChart = (index) => {
    setSelectedCharts(prev => prev.filter((_, i) => i !== index));
  };

  const toggleDatabase = (dbName) => {
    setExpandedDatabases(prev => ({
      ...prev,
      [dbName]: !prev[dbName]
    }));
  };

  const toggleCollection = (collectionKey) => {
    setExpandedCollections(prev => ({
      ...prev,
      [collectionKey]: !prev[collectionKey]
    }));
  };

  const groupedPlotGroups = allPlotGroups.reduce((acc, chart) => {
    if (!acc[chart.db]) acc[chart.db] = {};
    if (!acc[chart.db][chart.collection]) acc[chart.db][chart.collection] = [];
    acc[chart.db][chart.collection].push(chart);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-x-hidden">
      <StarsSpaceBG />
      
      <div className="relative z-10 pt-16 md:pt-20 p-4 md:p-6">
        <div className="mb-8">
          <button
            onClick={() => navigate('/visualization')}
            className="mb-4 px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 rounded-lg transition border border-gray-600"
          >
            ← Back to Visualization
          </button>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-2">
            Chart Comparison
          </h1>
          <p className="text-gray-400">
            Select charts from different databases and collections to compare
          </p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Menu */}
          <div className="lg:col-span-1">
            <div className="bg-gray-900/80 rounded-2xl border border-gray-700 p-6 h-[calc(100vh-200px)] overflow-y-auto">
              <h3 className="text-xl font-bold mb-4 text-white">
                📋 Available Charts
              </h3>
              
              {Object.entries(groupedPlotGroups).map(([dbName, collections]) => (
                <div key={dbName} className="mb-4">
                  <button
                    onClick={() => toggleDatabase(dbName)}
                    className="w-full text-left p-3 bg-blue-900/30 hover:bg-blue-900/50 rounded-lg flex justify-between items-center"
                  >
                    <span className="font-bold">{dbName}</span>
                    <span>{expandedDatabases[dbName] ? '−' : '+'}</span>
                  </button>
                  
                  {expandedDatabases[dbName] && (
                    <div className="ml-4 mt-2 space-y-2">
                      {Object.entries(collections).map(([collectionName, charts]) => (
                        <div key={collectionName}>
                          <button
                            onClick={() => toggleCollection(`${dbName}_${collectionName}`)}
                            className="w-full text-left p-2 bg-purple-900/30 hover:bg-purple-900/50 rounded flex justify-between items-center"
                          >
                            <span>{collectionName}</span>
                            <span>{expandedCollections[`${dbName}_${collectionName}`] ? '−' : '+'}</span>
                          </button>
                          
                          {expandedCollections[`${dbName}_${collectionName}`] && (
                            <div className="ml-4 mt-1 space-y-1">
                              {charts.map((chart, index) => {
                                const isSelected = selectedCharts.some(c => 
                                  c.id === chart.id && c.db === chart.db && c.collection === chart.collection
                                );
                                
                                return (
                                  <div
                                    key={chart.id}
                                    onClick={() => toggleChartSelection(chart)}
                                    className={`p-2 rounded cursor-pointer flex justify-between items-center ${
                                      isSelected ? 'bg-green-900/30' : 'hover:bg-gray-800'
                                    }`}
                                  >
                                    <div>
                                      <div className="font-medium">{chart.name}</div>
                                      <div className="text-xs text-gray-400">
                                        {chart.type} • {chart.db}/{chart.collection}
                                      </div>
                                    </div>
                                    {isSelected && <span className="text-green-400">✓</span>}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              {selectedCharts.length > 0 && (
                <div className="mt-6 p-4 bg-gray-800/50 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-green-400">
                      Selected: {selectedCharts.length} chart{selectedCharts.length !== 1 ? 's' : ''}
                    </span>
                    <button
                      onClick={() => setSelectedCharts([])}
                      className="text-sm px-3 py-1 bg-red-600/70 hover:bg-red-600 rounded"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedCharts.map((chart, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-700/50 rounded">
                        <div>
                          <span className="font-medium">{chart.name}</span>
                          <div className="text-xs text-gray-400">{chart.db}/{chart.collection}</div>
                        </div>
                        <button
                          onClick={() => removeChart(index)}
                          className="text-red-400 hover:text-red-300"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Right Panel - Chart */}
          <div className="lg:col-span-2">
            {selectedCharts.length === 0 ? (
              <div className="bg-gray-900/80 rounded-2xl border border-dashed border-gray-700 p-12 text-center h-full flex flex-col items-center justify-center">
                <div className="text-6xl mb-4">📋</div>
                <h3 className="text-xl font-bold mb-2 text-white">No Charts Selected</h3>
                <p className="text-gray-400 mb-4">Select charts from the left panel to compare</p>
                <ul className="text-left text-gray-300 space-y-1 text-sm">
                  <li>• Click on databases to expand collections</li>
                  <li>• Click on collections to view parameters</li>
                  <li>• Select charts to compare</li>
                </ul>
              </div>
            ) : loading ? (
              <div className="bg-gray-900/80 rounded-2xl border border-gray-700 p-12 text-center h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-300">Loading comparison data...</p>
                </div>
              </div>
            ) : (
              <div className="bg-gray-900/80 rounded-2xl border border-gray-700 p-6">
                <h3 className="text-xl font-bold mb-4 text-white">Comparison Chart</h3>
                
                <div style={{ height: '500px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={comparisonData}
                      margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                      <XAxis
                        dataKey="time"
                        stroke="#9CA3AF"
                        angle={-45}
                        textAnchor="end"
                        height={60}
                        tick={{ fontSize: 12 }}
                      />
                      <YAxis stroke="#9CA3AF" />
                      
                      <Tooltip
                        contentStyle={{
                          background: 'rgba(17, 24, 39, 0.95)',
                          border: '2px solid #3B82F6',
                          borderRadius: '8px',
                          fontSize: '14px',
                          color: 'white',
                          padding: '12px'
                        }}
                      />
                      
                      <Legend />
                      
                      {selectedCharts.map((chart, index) => (
                        <Area
                          key={index}
                          type="monotone"
                          dataKey={`chart_${index}`}
                          stroke={colors.charts.lineColors[index % colors.charts.lineColors.length]}
                          fill={`${colors.charts.lineColors[index % colors.charts.lineColors.length]}20`}
                          strokeWidth={2}
                          dot={false}
                          name={chart.name}
                        />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Simple Data Table */}
                {comparisonData.length > 0 && (
                  <div className="mt-6">
                    <h4 className="font-bold mb-3 text-white">Recent Data</h4>
                    <div className="overflow-auto max-h-60">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-800">
                            <th className="p-2 text-left">Time</th>
                            {selectedCharts.map((chart, index) => (
                              <th key={index} className="p-2 text-left">
                                {chart.name}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {comparisonData.slice(-10).map((row, rowIndex) => (
                            <tr key={rowIndex} className="border-b border-gray-700">
                              <td className="p-2">{row.time}</td>
                              {selectedCharts.map((chart, chartIndex) => {
                                const value = row[`chart_${chartIndex}`];
                                return (
                                  <td key={chartIndex} className="p-2">
                                    {value !== null && value !== undefined
                                      ? typeof value === 'number' ? value.toFixed(2) : 'N/A'
                                      : 'N/A'}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonPage;