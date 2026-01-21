import React, { useRef } from 'react';
import NormalChart from '../components/NormalChart';
import CompareChart from '../components/CompareChart';
import { useDataProcessor } from '../components/DataProcessor';

const ChartRenderer = ({ 
  id, 
  group, 
  currentData, 
  compareMode, 
  comparedGroupId, 
  fullScreenChart, 
  setFullScreenChart,
  downloadChart,
  setSelectedChartIds,
  isLiveModeActive,
  isStreaming,
  setCompareMode,
  setComparedGroupId,
  chartContainerRefs,
  liveStartTime,
  selectedDbName,
  selectedCollection
}) => {
  const { processDataForChart, processDataForCompare } = useDataProcessor();
  
  const regularChartRef = useRef(null);
  const dlHiddenChartRef = useRef(null);

React.useEffect(() => {
  if (regularChartRef.current) {
    chartContainerRefs.current[id] = regularChartRef.current;
  }

  return () => {
    delete chartContainerRefs.current[id];
  };
}, [id, chartContainerRefs]);

  const compareChartRef = useRef(null); // Ref for full compare chart (hidden or visible)
  
  const isInCompareMode = compareMode && comparedGroupId === id;
  
  // Process data once
  const processedDataForNormal = processDataForChart(group, currentData);
  const processedDataForCompare = processDataForCompare(group, currentData);
  
  if (isInCompareMode) {
    // Visible full compare mode
    return (
      <div key={`compare-${id}`} className="relative" ref={compareChartRef}>
        <CompareChart
          group={group}
          processedData={processedDataForCompare}
         svgExportRef={compareChartRef}
          fullScreenChart={fullScreenChart}
          downloadChart={() => downloadChart(`compare-${id}`)}
          exitCompareMode={() => {
            setCompareMode(false);
            setComparedGroupId(null);
          }}
          isLiveModeActive={isLiveModeActive}
          liveStartTime={liveStartTime} // Pass for filtering
          isStreaming={isStreaming}
        />
      </div>
    );
  } else {
    {group.hasDL && (
  <div
    ref={compareChartRef}
    style={{
      position: 'fixed',
      left: '-10000px',
      top: '0',
      width: '1200px',
      height: '800px',
      pointerEvents: 'none',
      opacity: 0,
      zIndex: -9999,
      background: '#0f172a'
    }}
  >
    <CompareChart
      group={group}
      processedData={processedDataForCompare}
      fullScreenChart={null}
      downloadChart={() => {}}
      exitCompareMode={() => {}}
      isLiveModeActive={isLiveModeActive}
      liveStartTime={liveStartTime}
      isStreaming={isStreaming}
      isHiddenForPDF={true}
    />
  </div>
)}

const dlHeight = Math.min(
  500 + processedDataForCompare.sorted.length * 2,
  1400
);

    // Normal mode + hidden full compare for PDF (if hasDL)
    return (
      <div key={id} className="relative" ref={regularChartRef} data-tutorial="chart-container">
        <NormalChart
          group={group}
          processedData={processedDataForNormal}
          fullScreenChart={fullScreenChart}
          setFullScreenChart={setFullScreenChart}
          downloadChart={() => downloadChart(id)}
          setSelectedChartIds={setSelectedChartIds}
          isLiveModeActive={isLiveModeActive}
          isStreaming={isStreaming}
          enterCompareMode={() => {
            setCompareMode(true);
            setComparedGroupId(id);
          }}
          compareMode={compareMode}
          comparedGroupId={comparedGroupId}
          liveStartTime={liveStartTime}
          regularChartRef={regularChartRef}
          dlChartElementRef={dlHiddenChartRef}
          selectedDbName={selectedDbName}
  selectedCollection={selectedCollection}
        />
        
        {group.hasDL && (
  <div
  ref={dlHiddenChartRef}
  data-chart-type="dl-hidden"
  style={{
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: "1200px",
    height: `${Math.max(1200, processedDataForCompare.sorted.length * 12)}px`,
    background: "#0f172a",
    padding: "24px",
    pointerEvents: "none",
    overflow: "visible"
  }}
>
    <CompareChart
      group={group}
      processedData={processedDataForCompare}
      isHiddenForPDF={true}
      isLiveModeActive={isLiveModeActive}
      liveStartTime={liveStartTime}
      isStreaming={isStreaming}
      fullScreenChart={null}
      downloadChart={() => {}}
      exitCompareMode={() => {}}
    />
  </div>
)}

        {/* NEW: Always render full hidden CompareChart for PDF capture (if hasDL) */}
        
      </div>
    );
  }
};

export default ChartRenderer;