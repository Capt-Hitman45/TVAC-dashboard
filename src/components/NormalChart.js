import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { StatusBulb, colors } from './ChartUtils';
import { generateSingleChartReport } from '../utils/generateSingleChartReport';
import ReactDOM from 'react-dom/client';
import html2canvas from 'html2canvas';
import ButtonTooltip from '../components/ButtonTooltip';



const NormalChart = ({
  group,
  processedData,
  fullScreenChart,
  setFullScreenChart,
  downloadChart,
  setSelectedChartIds,
  isLiveModeActive,
  isStreaming,
  enterCompareMode,
  compareMode,
  comparedGroupId,
  liveStartTime,
  dlCompareChartRef,
  dlChartElementRef,
  regularChartRef,
  selectedDbName,
  selectedCollection
}) => {
  console.log('🔍 NormalChart props:', {
    selectedDbName,
    selectedCollection,
    hasDbName: !!selectedDbName,
    hasCollection: !!selectedCollection
  });
  // Always create refs at the top level
  const internalChartRef = React.useRef(null);
  const internalCompareChartRef = React.useRef(null);

  // Use provided refs or internal ones
  const chartRef = regularChartRef || internalChartRef;
  const compareRef = dlChartElementRef;

  const { sorted, thresholds, yAxisRange, isPowerGroup, isStatusGroup } = processedData;

  if (sorted.length === 0) {
    return (
      <div key={`no-data-${group.id}`} className="text-center py-8 text-gray-400">
        <div className="mb-2">
          {isLiveModeActive
            ? `Live mode active - waiting for data for ${group.name}...`
            : `No data available for ${group.name}`
          }
        </div>
      </div>
    );
  }

  const latestPoint = sorted[sorted.length - 1];
  let latestStatus = 'UNKNOWN';

  if (isPowerGroup) {
    const val = latestPoint?.[group.id];

    if (val != null && thresholds) {
      if (thresholds.min != null && val < thresholds.min) {
        latestStatus = 'LOW';
      } else if (thresholds.max != null && val > thresholds.max) {
        latestStatus = 'HIGH';
      } else {
        latestStatus = 'NORMAL';
      }
    }
  } else {
    latestStatus =
      latestPoint?.[`${group.id}_status`] ??
      latestPoint?.status_normalized ??
      latestPoint?.status ??
      latestPoint?.heater_status ??
      latestPoint?.state ??
      'UNKNOWN';
  }

  const latestValue = latestPoint?.[group.id] ?? null;

  // Calculate Y-axis range for numeric charts
  const allValues = sorted
    .flatMap(d => [
      d[group.id + '_normal'],
      d[group.id + '_out_low'],
      d[group.id + '_out_high'],
      d[group.id + '_dl']
    ])
    .filter(v => v != null && !isNaN(v));

  let minValue = 0, maxValue = 100, padding = 10;
  if (allValues.length > 0 && !isStatusGroup && !isPowerGroup) {
    minValue = Math.min(...allValues);
    maxValue = Math.max(...allValues);
    minValue = Math.floor(minValue * 100) / 100;
    maxValue = Math.ceil(maxValue * 100) / 100;
    padding = (maxValue - minValue) * 0.1 || 1;
    padding = Math.round(padding * 100) / 100;
  }

  const isThisChartFullscreen = fullScreenChart === group.id;

  // In the NormalChart component, update the return statement:
  return (
    <>
      {/* Normal View (hidden when in fullscreen) */}
      {!isThisChartFullscreen && (
        <div
          ref={chartRef}
          key={`chart-${group.id}`}
          data-tutorial="chart-container"
          className="p-4 md:p-6 backdrop-blur-sm border hover:border-blue-500 rounded-xl mb-6 transition-all"
          style={{
            borderColor: colors.cards.border,
            background: colors.cards.bg
          }}
        >
          <ChartContent
            group={group}
            sorted={sorted}
            thresholds={thresholds}
            yAxisRange={yAxisRange}
            isPowerGroup={isPowerGroup}
            isStatusGroup={isStatusGroup}
            minValue={minValue}
            maxValue={maxValue}
            padding={padding}
            latestStatus={latestStatus}
            latestValue={latestValue}
            isLiveModeActive={isLiveModeActive}
            isStreaming={isStreaming}
            enterCompareMode={enterCompareMode}
            compareMode={compareMode}
            comparedGroupId={comparedGroupId}
            setFullScreenChart={() => setFullScreenChart(group.id)}
            downloadChart={() => downloadChart(group.id)}
            closeChart={() => setSelectedChartIds(prev => prev.filter(p => p !== group.id))}
            isFullscreen={false}
            chartRef={chartRef}
            compareRef={compareRef}
            liveStartTime={liveStartTime}
            selectedCollection={selectedCollection}
            selectedDbName={selectedDbName}
          />

        </div>
      )}

      {/* Fullscreen View */}
      {isThisChartFullscreen && (
        <div
          className="fixed inset-0 z-50"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(10px)'
          }}
          onClick={() => setFullScreenChart(null)}
        >
          <div
            className="w-full h-full p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              data-tutorial="chart-container"
              ref={chartRef} // Add ref to fullscreen container too
              className="relative w-full h-full bg-gray-900/95 rounded-2xl p-6 border border-cyan-500/50 shadow-2xl"
            >
              <ChartContent
                group={group}
                sorted={sorted}
                thresholds={thresholds}
                yAxisRange={yAxisRange}
                isPowerGroup={isPowerGroup}
                isStatusGroup={isStatusGroup}
                minValue={minValue}
                maxValue={maxValue}
                padding={padding}
                latestStatus={latestStatus}
                latestValue={latestValue}
                isLiveModeActive={isLiveModeActive}
                isStreaming={isStreaming}
                enterCompareMode={enterCompareMode}
                compareMode={compareMode}
                comparedGroupId={comparedGroupId}
                setFullScreenChart={() => setFullScreenChart(null)}
                downloadChart={() => downloadChart(group.id)}
                closeChart={() => setSelectedChartIds(prev => prev.filter(p => p !== group.id))}
                isFullscreen={true}
                chartRef={chartRef}
                compareRef={compareRef}
                liveStartTime={liveStartTime}
                selectedCollection={selectedCollection}
                selectedDbName={selectedDbName}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// ChartContent Component
const ChartContent = ({
  group,
  sorted,
  thresholds,
  yAxisRange,
  isPowerGroup,
  isStatusGroup,
  minValue,
  maxValue,
  padding,
  latestStatus,
  latestValue,
  isLiveModeActive,
  isStreaming,
  enterCompareMode,
  compareMode,
  comparedGroupId,
  setFullScreenChart,
  downloadChart,
  closeChart,
  isFullscreen = false,
  liveStartTime,
  chartRef,
  compareRef,
  selectedCollection,
  selectedDbName
}) => {
  const [isChartReady, setIsChartReady] = React.useState(false);

  // NEW: Effect to watch the ref and set ready state
  React.useEffect(() => {
    if (chartRef?.current) {
      setIsChartReady(true);
    }
  }, [chartRef]);
  return (
    <>
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-3 ${isFullscreen ? 'p-4 bg-black/30 rounded-lg mb-6' : ''}`}>
        <div>
          <h3 className="text-lg md:text-xl lg:text-2xl font-bold"
            style={{ color: colors.plots.primary }}>
            {group.name}
            {isLiveModeActive && isStreaming && (
              <span className="ml-2 inline-block w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            )}
          </h3>
          <div className="text-sm mt-2" style={{ color: colors.plots.accent }}>
            {isStatusGroup ? 'Status Parameter' : isPowerGroup ? `${group.unit || 'Value'}` : 'Numeric Parameter'}
            {group.hasDL && (
              <span className="ml-2 text-purple-500">
                (Has DL Temperature Data)
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <StatusBulb
            status={latestStatus}
            isNumeric={isPowerGroup}
            value={latestValue}
            thresholds={thresholds || {}}
          />

          {/* Compare Mode Toggle */}
          {group.hasDL && (
            <ButtonTooltip text="Compare regular temperature with DL temperature">
              <button
                data-no-export
                onClick={enterCompareMode}
                className="px-3 py-1.5 md:px-4 md:py-2 text-sm md:text-base 
                       bg-cyan-700/50 backdrop-blur-md text-white font-semibold 
                       rounded-lg hover:bg-transparent transition shadow-md 
                       flex items-center justify-center gap-1.5
                       neon-glow border border-cyan-400 
                       shadow-[0_0_10px_cyan] hover:shadow-[0_0_15px_cyan]"
                style={{
                  background: compareMode && comparedGroupId === group.id
                    ? 'rgba(34, 211, 238, 0.6)'
                    : undefined,
                  boxShadow: compareMode && comparedGroupId === group.id
                    ? '0 0 18px #22d3ee'
                    : undefined
                }}
              >
                {compareMode && comparedGroupId === group.id ? 'Exit Compare' : 'Compare DL'}
              </button>
            </ButtonTooltip>
          )}
          <ButtonTooltip text="Expand chart to fullscreen view">
            <button
              data-no-export
              onClick={setFullScreenChart}
              className="px-3 py-1.5 md:px-4 md:py-2 text-sm md:text-base 
                       bg-cyan-700/50 backdrop-blur-md text-white font-semibold 
                       rounded-lg hover:bg-transparent transition shadow-md 
                       flex items-center justify-center gap-1.5
                       neon-glow border border-cyan-400 
                       shadow-[0_0_10px_cyan] hover:shadow-[0_0_15px_cyan]"
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          </ButtonTooltip>

          <ButtonTooltip text="Generate PDF report including metadata and thresholds">
            <button
              data-no-export
              data-tutorial="report-btn"
              disabled={!isChartReady}
              title={!isChartReady ? "Chart still loading..." : "Generate PDF report"}
              onClick={async () => {
                if (!chartRef?.current) {
                  alert("Chart not ready");
                  return;
                }

                if (!selectedDbName || !selectedCollection) {
                  alert("Database or Collection not selected");
                  return;
                }

                await generateSingleChartReport({
                  group,
                  sorted,
                  thresholds,
                  chartElement: chartRef.current,
                  dlChartElement: compareRef?.current || null,
                  isLiveModeActive,
                  liveStartTime,
                  dbName: selectedDbName,
                  collection: selectedCollection
                });
              }}

              className={`px-3 py-1.5 md:px-4 md:py-2 text-sm md:text-base 
    bg-cyan-700/50 backdrop-blur-md text-white font-semibold 
    rounded-lg hover:bg-transparent transition shadow-md 
    flex items-center justify-center gap-1.5
    neon-glow border border-cyan-400 
    shadow-[0_0_10px_cyan] hover:shadow-[0_0_15px_cyan]
    ${!isChartReady ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isChartReady ? 'Generate Report' : 'Chart loading...'}
            </button>
          </ButtonTooltip>

          <ButtonTooltip text="Download chart as PNG image">
            <button
              data-no-export
              onClick={downloadChart}
              className="px-3 py-1.5 md:px-4 md:py-2 text-sm md:text-base 
                       bg-cyan-700/50 backdrop-blur-md text-white font-semibold 
                       rounded-lg hover:bg-transparent transition shadow-md 
                       flex items-center justify-center gap-1.5
                       neon-glow border border-cyan-400 
                       shadow-[0_0_10px_cyan] hover:shadow-[0_0_15px_cyan]"
            >
              Download
            </button>
          </ButtonTooltip>

          <ButtonTooltip text="Close this chart">
            <button
              data-no-export
              onClick={closeChart}
              className="px-3 py-1.5 md:px-4 md:py-2 text-sm md:text-base 
                     bg-red-700/40 backdrop-blur-md text-white font-semibold 
                     rounded-lg hover:bg-transparent transition shadow-md 
                     flex items-center justify-center gap-1.5
                     border border-red-400 
                     shadow-[0_0_10px_red] hover:shadow-[0_0_15px_red]"
              title="Close this chart"
            >
              ❌ Close
            </button>
          </ButtonTooltip>

        </div>
      </div>

      <div
        ref={compareRef}              // 🔥 MOVE REF HERE
        data-chart-export-root        // 🔥 ADD THIS
        style={{
          height: isFullscreen ? 'calc(100vh - 180px)' : '500px',
          width: '100%segmentation',
          paddingBottom: 0,
          marginBottom: 0
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          {isStatusGroup ? (
            <StatusChart sorted={sorted} group={group} isFullscreen={isFullscreen} />
          ) : isPowerGroup ? (
            <PowerChart sorted={sorted} group={group} thresholds={thresholds} yAxisRange={yAxisRange} isFullscreen={isFullscreen} />
          ) : (
            <NumericChart sorted={sorted} group={group} thresholds={thresholds} minValue={minValue} maxValue={maxValue} isFullscreen={isFullscreen} />
          )}
        </ResponsiveContainer>
      </div>
    </>
  );
};

// Status Chart Component
const StatusChart = ({ sorted, group, isFullscreen }) => {
  const param = group.parameters[0];
  const minValue = -1.5;
  const maxValue = 2.5;
  const padding = 0.5;

  return (
    <AreaChart
      data={sorted}
      margin={{ top: 10, right: 30, left: 0, bottom: 30 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke={colors.charts.grid} opacity={0.3} />
      <XAxis
        dataKey="time"
        stroke={colors.charts.axis}
        angle={isFullscreen ? 0 : -45}
        textAnchor={isFullscreen ? "middle" : "end"}
        height={isFullscreen ? 40 : 50}
        tick={{
          fontSize: isFullscreen ? 12 : 12,
          fill: colors.headings.sub,
          textAnchor: isFullscreen ? "middle" : "end"
        }}
        interval="preserveStartEnd"
      />
      <YAxis
        stroke={colors.charts.axis}
        domain={[minValue - padding, maxValue + padding]}
        ticks={[-1, 0, 1, 2]}
        tickFormatter={(value) => {
          if (value === -1) return 'CRITICAL';
          if (value === 0) return 'OFF';
          if (value === 1) return 'ON';
          if (value === 2) return 'BOOT/SAFE';
          return '';
        }}
        label={{
          value: 'Status',
          angle: -90,
          position: 'insideLeft',
          style: {
            fill: colors.plots.accent,
            fontSize: isFullscreen ? 14 : 14,
            fontWeight: 'bold'
          }
        }}
        tick={{ fill: colors.charts.axis, fontSize: isFullscreen ? 12 : 12 }}
      />
      <Tooltip
        contentStyle={{
          background: 'rgba(17, 24, 39, 0.95)',
          border: `2px solid ${colors.plots.primary}`,
          borderRadius: '8px',
          fontSize: isFullscreen ? '14px' : '14px',
          color: colors.headings.main,
          backdropFilter: 'blur(10px)',
          padding: '12px'
        }}
        labelStyle={{
          color: colors.plots.accent,
          fontWeight: 'bold',
          marginBottom: '8px'
        }}
        formatter={(value, name, props) => {
          const row = props.payload;

          const statusLabel =
            row?.[`${param}_status`] ??
            row?.status_normalized ??
            row?.status ??
            'UNKNOWN';

          return [
            <span key="value" style={{ color: colors.plots.primary }}>
              {String(statusLabel).toUpperCase()}
            </span>,
            <span key="name" style={{ color: colors.plots.accent }}>
              {param}
            </span>
          ];
        }}
        labelFormatter={(label) => {
          const item = sorted.find(d => d.time === label);
          return item ? `Time: ${item.date}` : `Time: ${label}`;
        }}
      />
      <Area
        type="stepAfter"
        dataKey={param}
        stroke={colors.plots.primary}
        fill={colors.plots.primary + '30'}
        strokeWidth={isFullscreen ? 2.5 : 2}
        // dot={false}
        // activeDot={{
        //   r: isFullscreen ? 7 : 6,
        //   fill: colors.plots.primary,
        //   stroke: '#fff',
        //   strokeWidth: 2
        // }}
        // name={param}
        isAnimationActive={false}
      />
    </AreaChart>
  );
};

// Power Chart Component
const PowerChart = ({ sorted, group, thresholds, yAxisRange, isFullscreen }) => {
  return (
    <AreaChart
      data={sorted}
      margin={{ top: 10, right: 30, left: 20, bottom: 30 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke={colors.charts.grid} opacity={0.3} />
      <XAxis
        dataKey="time"
        stroke={colors.charts.axis}
        angle={isFullscreen ? 0 : -45}
        textAnchor={isFullscreen ? "middle" : "end"}
        height={isFullscreen ? 40 : 50}
        tick={{
          fontSize: isFullscreen ? 12 : 12,
          fill: colors.headings.sub,
          textAnchor: isFullscreen ? "middle" : "end"
        }}
        interval="preserveStartEnd"
      />
      <YAxis
        stroke={colors.charts.axis}
        domain={yAxisRange ? [yAxisRange.min, yAxisRange.max] : ['auto', 'auto']}
        tickFormatter={(value) => value.toFixed(2)}
        label={{
          value: group.yAxisLabel || group.name,
          angle: -90,
          position: 'insideLeft',
          style: {
            fill: group.color || colors.plots.accent,
            fontSize: isFullscreen ? 14 : 14,
            fontWeight: 'bold'
          }
        }}
        tick={{ fill: colors.charts.axis, fontSize: isFullscreen ? 12 : 12 }}
      />
      <Tooltip
        contentStyle={{
          background: 'rgba(17, 24, 39, 0.95)',
          border: `2px solid ${group.color || colors.plots.primary}`,
          borderRadius: '8px',
          fontSize: isFullscreen ? '14px' : '14px',
          color: colors.headings.main,
          backdropFilter: 'blur(10px)',
          padding: '12px'
        }}
        labelStyle={{
          color: group.color || colors.plots.accent,
          fontWeight: 'bold',
          marginBottom: '8px'
        }}
        formatter={(value) => {
          const formattedValue = typeof value === 'number' ? value.toFixed(2) : value;
          return [
            <span key="value" style={{ color: group.color || colors.plots.primary, fontWeight: 'bold' }}>
              {formattedValue} {group.unit}
            </span>,
            <span key="name" style={{ color: colors.plots.accent }}>
              {group.name}
            </span>
          ];
        }}
        labelFormatter={(label) => {
          const item = sorted.find(d => d.time === label);
          return item ? `Time: ${item.date}` : `Time: ${label}`;
        }}
      />
      {thresholds && thresholds.min !== undefined && thresholds.min !== null && (
        <ReferenceLine
          y={thresholds.min}
          stroke={colors.charts.threshold.min}
          strokeDasharray="5 5"
          strokeWidth={2}
          label={{
            value: `Min: ${thresholds.min.toFixed(2)} ${group.unit}`,
            position: 'insideTopLeft',
            fill: colors.charts.threshold.min,
            fontSize: isFullscreen ? 10 : 9,
            offset: 10
          }}
        />
      )}
      {thresholds && thresholds.max !== undefined && thresholds.max !== null && (
        <ReferenceLine
          y={thresholds.max}
          stroke={colors.charts.threshold.max}
          strokeDasharray="5 5"
          strokeWidth={2}
          label={{
            value: `Max: ${thresholds.max.toFixed(2)} ${group.unit}`,
            position: 'insideTopRight',
            fill: colors.charts.threshold.max,
            fontSize: isFullscreen ? 10 : 9,
            offset: 10
          }}
        />
      )}
      <Area
        type="monotone"
        dataKey={group.id}
        stroke={group.color || colors.plots.primary}
        fill={`${group.color || colors.plots.primary}30`}
        strokeWidth={isFullscreen ? 2.5 : 2}
        // dot={{ r: 3, stroke: '#fff', strokeWidth: 1 }}
        // activeDot={{
        //   r: isFullscreen ? 7 : 6,
        //   stroke: '#fff',
        //   strokeWidth: 2
        // }}
        connectNulls={true}
        isAnimationActive={false}
        name={group.name}
      />
    </AreaChart>
  );
};

// Numeric Chart Component
const NumericChart = ({ sorted, group, thresholds, minValue, maxValue, isFullscreen }) => {
  return (
    <AreaChart
      data={sorted}
      margin={{ top: 10, right: 30, left: 0, bottom: 30 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke={colors.charts.grid} opacity={0.3} />
      <XAxis
        dataKey="time"
        stroke={colors.charts.axis}
        angle={isFullscreen ? 0 : -45}
        textAnchor={isFullscreen ? "middle" : "end"}
        height={isFullscreen ? 40 : 50}
        tick={{
          fontSize: isFullscreen ? 12 : 12,
          fill: colors.headings.sub,
          textAnchor: isFullscreen ? "middle" : "end"
        }}
        interval="preserveStartEnd"
      />
      <YAxis
        stroke={colors.charts.axis}
        allowDataOverflow={false}
        tickFormatter={(value) => value.toFixed(2)}
        label={{
          value: 'Value',
          angle: -90,
          position: 'insideLeft',
          style: {
            fill: colors.plots.accent,
            fontSize: isFullscreen ? 14 : 14,
            fontWeight: 'bold'
          }
        }}
        tick={{ fill: colors.charts.axis }}
      />
      <Tooltip
        contentStyle={{
          background: 'rgba(17, 24, 39, 0.95)',
          border: `2px solid ${colors.plots.primary}`,
          borderRadius: '8px',
          fontSize: isFullscreen ? '14px' : '14px',
          color: colors.headings.main,
          backdropFilter: 'blur(10px)',
          padding: '12px'
        }}
        labelStyle={{
          color: colors.plots.accent,
          fontWeight: 'bold',
          marginBottom: '8px'
        }}
        formatter={(value, name) => {
          if (value === null || value === undefined) return null;

          let displayName = name.replace(/_normal|_out$/, '');
          let valueColor = name.endsWith('_out') ? '#ff0000' : colors.plots.primary;
          const formattedValue = typeof value === 'number' ? value.toFixed(2) : value;

          return [
            <span key="value" style={{ color: valueColor, fontWeight: 'bold' }}>
              {formattedValue}
            </span>,
            <span key="name" style={{ color: colors.plots.accent }}>
              {displayName}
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
          fontSize: isFullscreen ? '12px' : '12px',
          paddingTop: '10px',
          color: colors.plots.accent,
          backdropFilter: 'blur(5px)',
          background: 'rgba(0,0,0,0.3)',
          borderRadius: '8px',
          padding: '8px 12px',
          marginTop: '10px',
        }}
        formatter={(value) => {
          if (value === "DL Temperature") {
            return <span style={{ color: '#8B5CF6' }}>{value}</span>;
          } else if (value === "Below Min") {
            return <span style={{ color: colors.charts.threshold.min }}>{value}</span>;
          } else if (value === "Above Max") {
            return <span style={{ color: colors.charts.threshold.max }}>{value}</span>;
          } else {
            return <span style={{ color: colors.plots.primary }}>{value}</span>;
          }
        }}
      />
      {thresholds && thresholds.min !== undefined && thresholds.min !== null && (
        <ReferenceLine
          y={thresholds.min}
          stroke={colors.charts.threshold.min}
          strokeDasharray="5 5"
          strokeWidth={2}
          ifOverflow="extendDomain"
          label={{
            value: `Min: ${thresholds.min.toFixed(2)}`,
            position: 'insideTopLeft',
            fill: colors.charts.threshold.min
          }}
        />
      )}
      {thresholds && thresholds.max !== undefined && thresholds.max !== null && (
        <ReferenceLine
          y={thresholds.max}
          stroke={colors.charts.threshold.max}
          strokeDasharray="5 5"
          strokeWidth={2}
          ifOverflow="extendDomain"
          label={{
            value: `Max: ${thresholds.max.toFixed(2)}`,
            position: 'insideTopRight',
            fill: colors.charts.threshold.max
          }}
        />
      )}
      <Area
        type="monotone"
        dataKey={group.id}
        stroke={colors.plots.primary}
        fill={colors.plots.primary + '30'}
        strokeWidth={isFullscreen ? 2.5 : 2}
        connectNulls
        isAnimationActive={false}
        name="Temperature"
        dot={({ cx, cy, payload }) => {
          if (!payload) return null;

          if (payload[`${group.id}_aboveMax`]) {
            return <circle cx={cx} cy={cy} r={4} fill={colors.charts.threshold.max} />;
          }

          if (payload[`${group.id}_belowMin`]) {
            return <circle cx={cx} cy={cy} r={4} fill={colors.charts.threshold.min} />;
          }

          // return <circle cx={cx} cy={cy} r={3} fill={colors.plots.primary} />;
        }}
      />
    </AreaChart>
  );
};

// CompareChartPreview Component - UPDATED
const CompareChartPreview = ({ group, sorted, thresholds }) => {
  // Check if we have actual DL data
  const hasDLData = sorted.some(d => d[`${group.id}_dl`] != null);

  if (!hasDLData) {
    return (
      <div style={{
        width: '800px',
        height: '450px',
        background: '#1a1a2e',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px'
      }}>
        <h4 style={{
          fontSize: '18px',
          color: '#8B5CF6',
          marginBottom: '10px'
        }}>
          DL Comparison Chart
        </h4>
        <p style={{ color: '#9CA3AF', textAlign: 'center' }}>
          No DL data available for comparison
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        width: '800px',
        height: '450px',
        background: '#1a1a2e',
        padding: '20px'
      }}
    >
      <h4 style={{
        fontSize: '18px',
        color: '#8B5CF6',
        marginBottom: '20px'
      }}>
        DL Comparison Chart - {group.name}
      </h4>

      <div style={{ height: 'calc(100% - 50px)' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={sorted.filter(d => d[`${group.id}_dl`] != null)}
            margin={{ top: 10, right: 30, left: 0, bottom: 30 }}
          >
            <CartesianGrid stroke="#374151" strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              dataKey="time"
              stroke="#9CA3AF"
              angle={-45}
              textAnchor="end"
              height={50}
              tick={{ fontSize: 10, fill: "#9CA3AF" }}
              interval="preserveStartEnd"
            />
            <YAxis
              stroke="#9CA3AF"
              tickFormatter={(value) => value.toFixed(2)}
              label={{
                value: 'Temperature (°C)',
                angle: -90,
                position: 'insideLeft',
                style: { fill: '#9CA3AF', fontSize: 12, fontWeight: 'bold' }
              }}
            />
            <Tooltip
              contentStyle={{
                background: 'rgba(17, 24, 39, 0.95)',
                border: '2px solid #8B5CF6',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#F3F4F6',
                backdropFilter: 'blur(10px)',
                padding: '8px'
              }}
              formatter={(value, name) => [
                `${value.toFixed(2)}°C`,
                name === group.id ? 'Regular Temperature' : 'DL Temperature'
              ]}
            />
            <Legend
              wrapperStyle={{
                fontSize: '11px',
                paddingTop: '10px',
                color: '#D1D5DB',
                background: 'rgba(0,0,0,0.3)',
                borderRadius: '8px',
                padding: '8px'
              }}
              formatter={(value) => {
                if (value === group.id) return 'Regular Temperature';
                if (value === `${group.id}_dl`) return 'DL Temperature';
                return value;
              }}
            />

            {/* Reference lines if thresholds exist */}
            {thresholds?.min && (
              <ReferenceLine
                y={thresholds.min}
                stroke="#EF4444"
                strokeDasharray="5 5"
                label={{
                  value: `Min: ${thresholds.min.toFixed(2)}`,
                  position: 'insideTopLeft',
                  fill: '#EF4444',
                  fontSize: 9
                }}
              />
            )}
            {thresholds?.max && (
              <ReferenceLine
                y={thresholds.max}
                stroke="#EF4444"
                strokeDasharray="5 5"
                label={{
                  value: `Max: ${thresholds.max.toFixed(2)}`,
                  position: 'insideTopRight',
                  fill: '#EF4444',
                  fontSize: 9
                }}
              />
            )}

            <Area
              type="monotone"
              dataKey={group.id}
              stroke="#22D3EE"
              fill="#22D3EE30"
              strokeWidth={2}
              name="Regular Temperature"
              isAnimationActive={false}
              dot={false}
            />
            <Area
              type="monotone"
              dataKey={`${group.id}_dl`}
              stroke="#8B5CF6"
              fill="none"
              strokeWidth={2}
              name="DL Temperature"
              isAnimationActive={false}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
export async function renderChartForExport({
  group,
  sorted,
  thresholds
}) {
  return new Promise((resolve) => {

    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-10000px";
    container.style.top = "0";
    container.style.width = "1200px";
    container.style.height = "600px";
    container.style.background = "#0f172a";
    document.body.appendChild(container);

    const root = ReactDOM.createRoot(container);
    const allValues = sorted
      .map(d => d[group.id])
      .filter(v => v != null && !isNaN(v));

    let minValue = 0;
    let maxValue = 100;

    if (allValues.length > 0) {
      minValue = Math.min(...allValues);
      maxValue = Math.max(...allValues);

      const padding = (maxValue - minValue) * 0.1 || 1;

      minValue -= padding;
      maxValue += padding;
    }

    root.render(
      <div style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "20px",
        boxSizing: "border-box",
        background: "#0f172a"
      }}>

        {/* TITLE */}
        <div style={{
          fontSize: "18px",
          fontWeight: "bold",
          color: "rgb(255, 140, 66)",
          marginBottom: "12px"
        }}>
          {group.name}
        </div>

        {/* TIME WINDOW INFO (for zoomed pages) */}
        <div style={{
          fontSize: "13px",
          color: "#9CA3AF",
          marginBottom: "15px"
        }}>
          Auto-scaled detailed view
        </div>

        {/* CHART */}
        <div style={{ flex: 1 }}>
          <ResponsiveContainer width="100%" height="100%">
            <NumericChart
              sorted={sorted}
              group={group}
              thresholds={thresholds}
              minValue={Math.min(...sorted.map(d => d[group.id]).filter(v => v != null))}
              maxValue={Math.max(...sorted.map(d => d[group.id]).filter(v => v != null))}
              isFullscreen={false}
            />
          </ResponsiveContainer>
        </div>

      </div>
    );



    setTimeout(async () => {
      const canvas = await html2canvas(container, {
        scale: 1.2,
        backgroundColor: "#0f172a",
        onclone: (clonedDoc) => {
          clonedDoc.querySelectorAll("[data-no-export]").forEach(el => {
            el.style.display = "none";
          });
        }
      });

      root.unmount();
      document.body.removeChild(container);

      resolve(canvas);
    }, 300);
  });
}
export default NormalChart;