// src/components/visualization/CompareChart.js
import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { colors } from './ChartUtils';

const CompareChart = ({
  group,
  processedData,
  fullScreenChart,
  downloadChart,
  exitCompareMode,
  isLiveModeActive,
  isHiddenForPDF = false,       // tells us this is the hidden clone for PDF
}) => {
  const { sorted, stats, yAxisRange } = processedData;
  
  if (sorted.length === 0) {
    return (
      <div key={`no-compare-data-${group.id}`} className="text-center py-8 text-gray-400">
        No data available for comparison
      </div>
    );
  }

  // NEW: Skip rendering chart if no DL data (prevents empty/black plot)
  if (!sorted.some(d => d[`${group.id}_dl`] != null)) {
    return (
      <div className="text-center py-8 text-gray-400">
        No DL temperature data available for comparison
      </div>
    );
  }

  // For hidden/PDF version: force a fixed large size so Recharts can layout properly
  const chartHeight = isHiddenForPDF 
    ? 600                                 // Tall enough for stats + chart + legend
    : fullScreenChart === group.id 
      ? 'calc(100vh - 200px)' 
      : '600px';

  const containerStyle = isHiddenForPDF
    ? {
        width: '100%',
        height: '100%',
        minHeight: '800px',               // Ensure enough vertical space
        background: 'rgba(15, 23, 42, 0.95)', // Dark bg for clean capture
        padding: '16px',
        boxSizing: 'border-box',
      }
    : {}; // normal mode uses className styles

  return (
    <div
      className={`rounded-xl mb-6 transition-all ${fullScreenChart === group.id
        ? 'fixed inset-0 z-50 p-4 m-0'
        : 'p-4 md:p-6 backdrop-blur-sm border hover:border-purple-500'
        }`}
      style={fullScreenChart === group.id ? {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        overflow: 'auto',
        background: 'transparent',
        backdropFilter: 'blur(2px)'
      } : {
        borderColor: 'transparent',
        background: colors.cards.bg,
        boxShadow: '0 0 40px rgba(139, 92, 246, 0.3)'
      }}
    >
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-3 ${fullScreenChart === group.id ? 'p-4 bg-black/40 rounded-lg' : ''
        }`}>
        <div>
          <h3 className="text-lg md:text-xl lg:text-2xl font-bold"
            style={{ color: 'orange' }}>
            {group.name} - Compare Mode
          </h3>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <button
          data-no-export
  onClick={exitCompareMode}
  className="px-3 py-1.5 md:px-4 md:py-2 text-sm md:text-base 
             bg-purple-700/50 backdrop-blur-md text-white font-semibold 
             rounded-lg hover:bg-transparent transition shadow-md 
             flex items-center justify-center gap-2
             neon-glow border border-purple-400 
             shadow-[0_0_12px_purple] hover:shadow-[0_0_20px_purple]"
>
  ← Back to Normal
</button>
          <button
          data-no-export
  onClick={() => downloadChart(`compare-${group.id}`)}
  className="px-3 py-1.5 md:px-4 md:py-2 text-sm md:text-base 
             bg-purple-700/50 backdrop-blur-md text-white font-semibold 
             rounded-lg hover:bg-transparent transition shadow-md 
             flex items-center justify-center 
             neon-glow border border-purple-400 
             shadow-[0_0_10px_purple] hover:shadow-[0_0_15px_purple]"
>
  Download
</button>
        </div>
      </div>
      
      {/* Statistics Panel */}
      <div className="mb-6 p-4 rounded-xl border" style={{
        borderColor: 'transparent',
        boxShadow: '0 0 8px rgba(151, 107, 255, 0.5)',
        background: 'rgba(31, 41, 55, 0.6)'
      }}>
        <h4 className="text-md font-bold mb-3" style={{ color: '#e0d5f8ff' }}>
           Comparison Statistics
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(255, 107, 53, 0.1)' }}>
            <div className="text-sm" style={{ color: colors.plots.accent }}>Regular Temp</div>
            <div className="text-xl font-bold" style={{ color: colors.plots.primary }}>
              {stats.regularCount} points
            </div>
          </div>
          <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(139, 92, 246, 0.1)' }}>
            <div className="text-sm" style={{ color: colors.plots.accent }}>DL Temp</div>
            <div className="text-xl font-bold" style={{ color: '#8B5CF6' }}>
              {stats.dlCount} points
            </div>
          </div>
          <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(239, 68, 68, 0.1)' }}>
            <div className="text-sm" style={{ color: colors.plots.accent }}>Avg Deviation</div>
            <div className="text-xl font-bold" style={{ color: '#EF4444' }}>
              {stats.avgDeviation ? `${stats.avgDeviation}°C` : 'N/A'}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(59, 130, 246, 0.1)' }}>
            <div className="text-sm" style={{ color: colors.plots.accent }}>Max/Min</div>
            <div className="text-lg font-bold" style={{ color: colors.status.info }}>
              {stats.maxDeviation ? `${stats.maxDeviation}°C / ${stats.minDeviation}°C` : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      <div style={{
        height: fullScreenChart === group.id ?
          'calc(100vh - 200px)' :
          '600px',
        width: '100%'
      }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={sorted}
            margin={{ top: 10, right: 30, left: 0, bottom: 30 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={colors.charts.grid} opacity={0.3} />
            <XAxis
              dataKey="time"
              stroke={colors.charts.axis}
              angle={fullScreenChart === group.id ? 0 : -45}
              textAnchor={fullScreenChart === group.id ? "middle" : "end"}
              height={fullScreenChart === group.id ? 40 : 50}
              tick={{
                fontSize: fullScreenChart === group.id ? 12 : 12,
                fill: colors.headings.sub,
                textAnchor: fullScreenChart === group.id ? "middle" : "end"
              }}
              interval="preserveStartEnd"
            />
            <YAxis
              stroke={colors.charts.axis}
              domain={yAxisRange ? [yAxisRange.min, yAxisRange.max] : ['auto', 'auto']}
              tickFormatter={(value) => value.toFixed(2)}
              label={{
                value: 'Temperature (°C)',
                angle: -90,
                position: 'insideLeft',
                style: {
                  fill: colors.plots.accent,
                  fontSize: fullScreenChart === group.id ? 14 : 14,
                  fontWeight: 'bold'
                }
              }}
              tick={{ fill: colors.charts.axis, fontSize: fullScreenChart === group.id ? 12 : 12 }}
            />
            
            <Tooltip
              contentStyle={{
                background: 'rgba(17, 24, 39, 0.98)',
                border: '2px solid #8B5CF6',
                borderRadius: '8px',
                fontSize: fullScreenChart === group.id ? '14px' : '14px',
                color: colors.headings.main,
                backdropFilter: 'blur(10px)',
                padding: '12px'
              }}
              labelStyle={{
                color: '#8B5CF6',
                fontWeight: 'bold',
                marginBottom: '8px'
              }}
              formatter={(value, name) => {
                if (value === null || value === undefined) return null;
                
                let displayValue = typeof value === 'number' ? value.toFixed(2) : value;
                let color = colors.plots.primary;
                let label = name;
                
                if (name.includes('_dl')) {
                  color = '#8B5CF6';
                  label = 'DL Temperature';
                } else if (name.includes('_regular')) {
                  color = colors.plots.primary;
                  label = 'Regular Temperature';
                } else if (name.includes('_deviation')) {
                  color = '#EF4444';
                  label = 'Deviation (Reg - DL)';
                }
                
                return [
                  <span key="value" style={{ color, fontWeight: 'bold' }}>
                    {displayValue}°C
                  </span>,
                  <span key="name" style={{ color: colors.plots.accent }}>
                    {label}
                  </span>
                ];
              }}
              labelFormatter={(label) => {
                const item = sorted.find(d => d.time === label);
                return item ? `Time: ${item.date}` : `Time: ${label}`;
              }}
            />
            
            <Legend
              wrapperStyle={{
                fontSize: fullScreenChart === group.id ? '12px' : '12px',
                paddingTop: '10px',
                color: colors.plots.accent,
                backdropFilter: 'blur(5px)',
                background: 'rgba(0,0,0,0.3)',
                borderRadius: '8px',
                padding: '8px 12px',
                marginTop: '10px'
              }}
            />
            
            {/* Regular Temperature */}
            <Area
              type="monotone"
              dataKey={`${group.id}_regular`}
              stroke={colors.plots.primary}
              fill={`${colors.plots.primary}20`}
              strokeWidth={2}
              dot={{ r: 3, stroke: '#fff', strokeWidth: 1 }}
              activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
              connectNulls
              isAnimationActive={false}
              name="Regular Temperature"
            />
            
            {/* DL Temperature */}
            <Area
              type="monotone"
              dataKey={`${group.id}_dl`}
              stroke="#8B5CF6"
              fill="#8B5CF620"
              strokeWidth={2}
              dot={{ r: 3, stroke: '#fff', strokeWidth: 1 }}
              activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
              connectNulls
              isAnimationActive={false}
              name="DL Temperature"
            />
            
            {/* Deviation Line */}
            {sorted.some(d => d[`${group.id}_deviation_raw`] != null) && (
              <Area
                type="monotone"
                dataKey={`${group.id}_deviation_raw`}
                stroke="#EF4444"
                fill="#EF444410"
                strokeWidth={1.5}
                dot={false}
                connectNulls
                isAnimationActive={false}
                name="Deviation"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default CompareChart;