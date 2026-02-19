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

  const compareChartRef = useRef(null);
  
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
          liveStartTime={liveStartTime}
          isStreaming={isStreaming}
        />
      </div>
    );
  } else {
    // Hidden compare chart for PDF
    if (group.hasDL) {
      return (
        <>
          <div
            key={id}
            className="relative"
            ref={regularChartRef}
            data-tutorial="chart-container"
          >
            {/* Normal Chart (could be gauge or regular chart) */}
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
          </div>
          
          {/* Hidden DL Chart for PDF */}
          <div
            ref={dlHiddenChartRef}
            data-chart-type="dl-hidden"
            style={{
              position: "fixed",
              left: "-10000px",
              top: "0",
              width: "1200px",
              background: "#0f172a",
              padding: "24px",
              pointerEvents: "none",
              height: `${Math.min(
                1000 + processedDataForCompare.sorted.length * 6,
                1600
              )}px`,
              overflow: "hidden",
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
        </>
      );
    } else {
      // No DL data, just normal chart
      return (
        <div
          key={id}
          className="relative"
          ref={regularChartRef}
          data-tutorial="chart-container"
        >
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
        </div>
      );
    }
  }
};

export default ChartRenderer;