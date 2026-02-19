import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import html2canvas from 'html2canvas';
import StarsVideoBG from '../ui/video';
import DriverTutorial from '../components/DriverTutorial';
import LivePressureGauge from '../components/LivePressureGauge';
import TankPressureGauge from '../components/TankPressureGauge';
// Import components
import Sidebar from '../components/Sidebar';
import ChartRenderer from './ChartRender';
import { useDataProcessor } from '../components/DataProcessor';
import { createSSEConnection, getStorageKey, colors } from '../components/ChartUtils';
import InfoTooltip from '../components/InfoTooltip';

import API_BASE from '../config/api';

const VisualizationPage = () => {
  const navigate = useNavigate();

  // State variables
  const [databases, setDatabases] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedDb, setSelectedDb] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('');
  const [parameters, setParameters] = useState([]);
  const [plotGroups, setPlotGroups] = useState([]);
  const [fullScreenChart, setFullScreenChart] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isLiveModeActive, setIsLiveModeActive] = useState(false);
  const [liveStartTime, setLiveStartTime] = useState(null);
  const [liveConfirmationDialog, setLiveConfirmationDialog] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  // Compare mode state
  const [compareMode, setCompareMode] = useState(false);
  const [comparedGroupId, setComparedGroupId] = useState(null);

  // Data stores
  const [liveDataStore, setLiveDataStore] = useState({});
  const [historicalData, setHistoricalData] = useState({});
  const [currentData, setCurrentData] = useState([]);

  // Selected charts
  const [selectedChartIds, setSelectedChartIds] = useState([]);

  // Refs
  const chartContainerRefs = useRef({});
  const sseConnections = useRef({});
  const globalLiveStartRef = useRef(null);
  const parametersStore = useRef({});
  const plotGroupsStore = useRef({});
  const reconnectionDelays = useRef({});

  const [showTutorial, setShowTutorial] = useState(false);
  const [showTutorialPrompt, setShowTutorialPrompt] = useState(false);
  const [timeWindow, setTimeWindow] = useState("ALL");
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);

  // Data processor hook
  const { groupParameters } = useDataProcessor();

  // Clear parameters on collection change
  const clearParametersOnCollectionChange = () => {
    setParameters([]);
    setPlotGroups([]);
    setCurrentData([]);
  };

  // Update current data based on mode
  const updateCurrentData = useCallback(() => {
    if (!selectedDb || !selectedCollection) {
      setCurrentData([]);
      return;
    }
    const key = getStorageKey(selectedDb, selectedCollection);
    if (isLiveModeActive) {
      const allData = liveDataStore[key] || [];
      const liveStartTimestamp = globalLiveStartRef.current;
      if (liveStartTimestamp) {
        const filteredLive = allData.filter(d => d.timestamp >= liveStartTimestamp);
        const uniqueData = filteredLive.filter((obj, index, self) =>
          index === self.findIndex((t) => (
            t.timestamp === obj.timestamp &&
            t.parameter === obj.parameter
          ))
        );
        setCurrentData(getFilteredDataByTime(uniqueData));
      } else {
        setCurrentData(getFilteredDataByTime(allData));
      }
    } else {
      setCurrentData(getFilteredDataByTime(historicalData[key] || []));
    }
  }, [selectedDb, selectedCollection, isLiveModeActive, historicalData, liveDataStore]);

  const downloadChart = async (chartId) => {
    const chartElement = chartContainerRefs.current[chartId];
    if (!chartElement) {
      console.error('Download failed: chart ref missing', chartId);
      return;
    }

    // add export class (same as before)
    chartElement.classList.add('chart-export-bg');

    try {
      const canvas = await html2canvas(chartElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: null   // 🔥 DO NOT FORCE COLOR
      });

      const link = document.createElement('a');
      link.download = `${chartId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      chartElement.classList.remove('chart-export-bg');
    }
  };

  // Fetch databases
  const fetchDatabases = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/databases`);
      const data = await res.json();
      if (data.success) {
        setDatabases(data.databases || []);
        if (data.databases && data.databases.length > 0) {
          setSelectedDb(data.databases[0]);
        }
      }
    } catch (err) {
      console.error("Database fetch error:", err);
    }
  }, []);

  // Fetch collections
  const fetchCollections = useCallback(async (dbName) => {
    try {
      const res = await fetch(`${API_BASE}/api/collections?dbName=${encodeURIComponent(dbName)}`);
      const data = await res.json();
      if (data.success) {
        setCollections(data.collections || []);
        if (data.collections && data.collections.length > 0) {
          setSelectedCollection(data.collections[0]);
        } else {
          setSelectedCollection('');
          clearParametersOnCollectionChange();
        }
      }
    } catch (err) {
      console.error("Collections fetch error:", err);
    }
  }, []);

  // Fetch collection data
  const fetchCollectionData = useCallback(async () => {
    if (!selectedDb || !selectedCollection) return;
    const key = getStorageKey(selectedDb, selectedCollection);
    setLoading(true);
    try {
      const [telemetryRes, paramsRes] = await Promise.all([
        fetch(`${API_BASE}/api/telemetry?dbName=${selectedDb}&collection=${selectedCollection}&limit=60000`),
        fetch(`${API_BASE}/api/parameters?dbName=${selectedDb}&collection=${selectedCollection}`)
      ]);

      if (!telemetryRes.ok) throw new Error('Failed to load telemetry');
      const telemetry = await telemetryRes.json();

      let processedData = [];
      if (telemetry.data && Array.isArray(telemetry.data)) {
        processedData = telemetry.data.map(item => {
          const isStsCollection = selectedCollection.toLowerCase().endsWith('_sts');
          const isPowerCollection = selectedCollection.toLowerCase().includes('_power') ||
            selectedCollection.toLowerCase().includes('_pwr');

          let parameterName;
          if (isStsCollection) {
            parameterName = item.subsystem || item.parameter || 'unknown';
          } else {
            parameterName = item.parameter || 'unknown';
          }

          let rawValue;
          if (isPowerCollection) {
            rawValue = item.voltage_v !== undefined ? item.voltage_v :
              item.current_a !== undefined ? item.current_a :
                item.power_w !== undefined ? item.power_w :
                  item.value !== undefined ? item.value : null;
          } else {
            rawValue = item.yValue !== undefined ? item.yValue :
              item.temperature_c !== undefined ? item.temperature_c :
                item.value !== undefined ? item.value : null;
          }

          const voltage_v = item.voltage_v !== undefined ? Number(item.voltage_v) : null;
          const current_a = item.current_a !== undefined ? Number(item.current_a) : null;
          const power_w = item.power_w !== undefined ? Number(item.power_w) : null;

          const statusValue = item.status || item.heater_status || item.state || null;

          const minThreshold = item.min_limit !== undefined ? item.min_limit :
            item.min_threshold !== undefined ? item.min_threshold :
              item.min_threshold_val !== undefined ? item.min_threshold_val : null;
          const maxThreshold = item.max_limit !== undefined ? item.max_limit :
            item.max_threshold !== undefined ? item.max_threshold :
              item.max_threshold_val !== undefined ? item.max_threshold_val : null;

          const numericValue = rawValue !== null ? Number(rawValue) : null;
          const dlTemperature = item.dl_temperature_c !== undefined
            ? Number(item.dl_temperature_c)
            : null;

          const isNumeric = numericValue !== null && !isNaN(numericValue);

          let isStatusOnly = false;
          const statusStr = String(statusValue || '').toLowerCase();
          const hasValidStatus = ['on', 'off', 'boot', 'safe', 'normal', 'critical', 'high', 'low'].includes(statusStr);
          if (isStsCollection && hasValidStatus) {
            isStatusOnly = true;
          } else if (!isNumeric && hasValidStatus) {
            isStatusOnly = true;
          }

          return {
            ...item,
            timestamp: new Date(
              item.parsed_time_ist || item.timestamp || item.createdAt || Date.now()
            ).getTime(),
            date: new Date(
              item.parsed_time_ist || item.timestamp || item.createdAt || Date.now()
            ).toLocaleString(),
            parameter: parameterName,
            voltage_v: voltage_v,
            current_a: current_a,
            power_w: power_w,
            yValue: numericValue,
            temperature_c: numericValue,
            dl_temperature_c: dlTemperature,
            numeric_value: numericValue,
            status_value: statusValue ? String(statusValue).toLowerCase() : null,
            status_normalized: statusValue ? String(statusValue).trim().toLowerCase() : null,
            is_numeric: isNumeric,
            is_status: isStatusOnly,
            min_threshold: minThreshold !== null ? Number(minThreshold) : null,
            max_threshold: maxThreshold !== null ? Number(maxThreshold) : null,
            status: statusValue || 'UNKNOWN'
          };
        }).filter(d => d.timestamp && d.parameter);
      }

      setHistoricalData(prev => ({
        ...prev,
        [key]: processedData
      }));

      let paramList = [];
      if (paramsRes.ok) {
        const params = await paramsRes.json();
        if (params.success && params.parameters && Array.isArray(params.parameters)) {
          paramList = params.parameters;
        }
      }
      if (paramList.length === 0) {
        paramList = [...new Set(processedData.map(item => item.parameter).filter(Boolean))];
      }

      setParameters(paramList);
      parametersStore.current[key] = paramList;
      const groups = groupParameters(paramList, processedData, selectedCollection);
      setPlotGroups(groups);
      plotGroupsStore.current[key] = groups;
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedDb, selectedCollection, groupParameters]);

  // Live mode functions
  const startLiveMode = () => {
    setLiveConfirmationDialog(true);
  };

  const confirmLiveMode = () => {
    const startTime = Date.now();
    setLiveStartTime(startTime);
    setIsLiveModeActive(true);
    setLiveConfirmationDialog(false);
    setLiveDataStore({});
    globalLiveStartRef.current = startTime;

    startSSEForAllCollections();
  };

  const stopLiveMode = () => {
    setIsLiveModeActive(false);
    setLiveStartTime(null);
    globalLiveStartRef.current = null;
    cleanupAllSSE();
  };

  const handleTutorialComplete = () => {
    // Mark tutorial as completed in localStorage
    localStorage.setItem('missionCompleted', 'true');
    setShowTutorial(false);
  };

  // SSE functions
  const startSSEConnection = useCallback((db) => {
    const combinedKey = `${db}_all`;
    if (sseConnections.current[combinedKey]) {
      sseConnections.current[combinedKey].close();
    }
    if (!db) {
      console.error('Cannot start SSE: No database');
      return;
    }

    console.log(`🔄 Starting COMBINED SSE for ${db}`);
    const eventSource = createSSEConnection(
      `${API_BASE}/api/telemetry/live-all?dbName=${db}`
    );
    sseConnections.current[combinedKey] = eventSource;
    setConnectionStatus('connecting');

    eventSource.onopen = () => {
      console.log(`✅ COMBINED SSE Connection established for ${db}`);
      setConnectionStatus('connected');
      setIsStreaming(true);
    };

    eventSource.onmessage = (event) => {
      try {
        if (event.data === ': keepalive') return;

        const parsedData = JSON.parse(event.data);
        if (parsedData.type === 'data' && parsedData.data && parsedData.collection) {
          const col = parsedData.collection;
          const key = getStorageKey(db, col);
          const isStsCollection = col.toLowerCase().endsWith('_sts');
          const isPowerCollection = col.toLowerCase().includes('_power') ||
            col.toLowerCase().includes('_pwr');

          let parameterName;
          if (isStsCollection) {
            parameterName = parsedData.data.subsystem ||
              parsedData.data.parameter ||
              'unknown';
          } else {
            parameterName = parsedData.data.parameter ||
              parsedData.data.sensor ||
              'unknown';
          }

          const statusValue = parsedData.data.status ||
            parsedData.data.heater_status ||
            parsedData.data.state ||
            null;

          let rawValue;
          if (isPowerCollection) {
            rawValue = parsedData.data.voltage_v !== undefined ? parsedData.data.voltage_v :
              parsedData.data.current_a !== undefined ? parsedData.data.current_a :
                parsedData.data.power_w !== undefined ? parsedData.data.power_w :
                  parsedData.data.value !== undefined ? parsedData.data.value : null;
          } else {
            rawValue = parsedData.data.yValue !== undefined ? parsedData.data.yValue :
              parsedData.data.temperature_c !== undefined ? parsedData.data.temperature_c :
                parsedData.data.value !== undefined ? parsedData.data.value : null;
          }

          const voltage_v = parsedData.data.voltage_v !== undefined ? Number(parsedData.data.voltage_v) : null;
          const current_a = parsedData.data.current_a !== undefined ? Number(parsedData.data.current_a) : null;
          const power_w = parsedData.data.power_w !== undefined ? Number(parsedData.data.power_w) : null;

          const minThreshold = parsedData.data.min_limit !== undefined ? parsedData.data.min_limit :
            parsedData.data.min_threshold !== undefined ? parsedData.data.min_threshold :
              parsedData.data.min_threshold_val !== undefined ? parsedData.data.min_threshold_val : null;
          const maxThreshold = parsedData.data.max_limit !== undefined ? parsedData.data.max_limit :
            parsedData.data.max_threshold !== undefined ? parsedData.data.max_threshold :
              parsedData.data.max_threshold_val !== undefined ? parsedData.data.max_threshold_val : null;

          const dlTemperature = parsedData.data.dl_temperature_c !== undefined
            ? Number(parsedData.data.dl_temperature_c)
            : null;

          const numericValue = rawValue !== null ? Number(rawValue) : null;
          const isNumeric = numericValue !== null && !isNaN(numericValue);

          let isStatusOnly = false;
          const statusStr = String(statusValue || '').toLowerCase();
          const hasValidStatus = ['on', 'off', 'boot', 'safe', 'normal', 'critical'].includes(statusStr);
          if (isStsCollection && hasValidStatus) {
            isStatusOnly = true;
          } else if (!isNumeric && hasValidStatus) {
            isStatusOnly = true;
          }

          const newDataPoint = {
            ...parsedData.data,
            timestamp: Date.now(),
            date: new Date().toLocaleString(),
            parameter: parameterName,
            dl_temperature_c: dlTemperature,
            voltage_v: voltage_v,
            current_a: current_a,
            power_w: power_w,
            yValue: rawValue,
            temperature_c: rawValue,
            numeric_value: rawValue,
            status_value: statusValue ? String(statusValue).toLowerCase() : null,
            status_normalized: statusValue ? String(statusValue).trim().toLowerCase() : null,
            is_numeric: isNumeric,
            is_status: isStatusOnly,
            min_threshold: minThreshold !== null ? Number(minThreshold) : null,
            max_threshold: maxThreshold !== null ? Number(maxThreshold) : null,
            status: statusValue || 'UNKNOWN'
          };

          setLiveDataStore(prev => {
            const currentLiveData = prev[key] || [];
            const updatedLiveData = [...currentLiveData, newDataPoint];
            const trimmedData = updatedLiveData.slice(-1000);
            return {
              ...prev,
              [key]: trimmedData
            };
          });

          if (parameterName && parameterName !== 'unknown') {
            let currentParams = parametersStore.current[key] || [];
            if (!currentParams.includes(parameterName)) {
              currentParams = [...new Set([...currentParams, parameterName])];
              parametersStore.current[key] = currentParams;

              let currentGroups = plotGroupsStore.current[key] || [];
              const existingGroup = currentGroups.find(g => g.parameters.includes(parameterName));
              if (!existingGroup) {
                const groupType = isStatusOnly ? 'status' : isNumeric ? 'numeric' : null;
                if (groupType) {
                  const newGroup = {
                    id: parameterName.toLowerCase().replace(/\s/g, '-').replace(/[^a-z0-9-]/g, ''),
                    name: parameterName,
                    parameters: [parameterName],
                    type: groupType
                  };
                  currentGroups = [...currentGroups, newGroup];
                  plotGroupsStore.current[key] = currentGroups;
                }
              }

              if (db === selectedDb && col === selectedCollection) {
                setParameters(currentParams);
                setPlotGroups(currentGroups);
              }
            }
          }
        } else if (parsedData.type === 'connected') {
          console.log('✅ COMBINED SSE Connected:', parsedData.message);
          setConnectionStatus('connected');
          setIsStreaming(true);
        }
      } catch (error) {
        console.error('Error parsing SSE data:', error, event.data);
      }
    };

    eventSource.onerror = (error) => {
      console.error(`❌ COMBINED SSE Connection error for ${db}:`, error);
      setConnectionStatus('error');
      setIsStreaming(false);

      const key = `${db}_backoff`;
      let delay = reconnectionDelays.current[key] || 5000;
      delay = Math.min(delay * 2, 20000);
      reconnectionDelays.current[key] = delay;

      setTimeout(() => {
        if (isLiveModeActive) {
          console.log(`🔄 Attempting COMBINED SSE reconnection for ${db} in ${delay / 1000}s...`);
          startSSEConnection(db);
        }
      }, delay);
    };
  }, [isLiveModeActive, selectedDb, selectedCollection]);

  const startSSEForAllCollections = useCallback(() => {
    if (!selectedDb) return;
    startSSEConnection(selectedDb);
  }, [selectedDb, startSSEConnection]);

  const cleanupAllSSE = () => {
    Object.values(sseConnections.current).forEach(es => es.close());
    sseConnections.current = {};
    reconnectionDelays.current = {};
    setIsStreaming(false);
    setConnectionStatus('disconnected');
  };

  // Effects
  useEffect(() => {
    fetchDatabases();
    return () => {
      cleanupAllSSE();
    };
  }, [fetchDatabases]);

  // 🔥 AUTO SELECT DB & COLLECTION FROM URL
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const dbParam = params.get("db");
    const collectionParam = params.get("collection");
    const parameterParam = params.get("parameter");

    if (dbParam) setSelectedDb(dbParam);
    if (collectionParam) setSelectedCollection(collectionParam);

    if (parameterParam) {
      const id = parameterParam
        .toLowerCase()
        .replace(/\s/g, '-')
        .replace(/[^a-z0-9-]/g, '');

      setSelectedChartIds([id]);
    }
  }, [location.search]);




  useEffect(() => {
    const hasCompleted = localStorage.getItem('missionCompleted');
    const hasAsked = sessionStorage.getItem('askedTutorial');

    if (!hasCompleted && !hasAsked) {
      setShowTutorialPrompt(true); // 🔥 show modal
      sessionStorage.setItem('askedTutorial', 'true');
    }
  }, []);

  useEffect(() => {
    if (selectedDb) {
      fetchCollections(selectedDb);
      clearParametersOnCollectionChange();
    } else {
      setCollections([]);
      setSelectedCollection('');
    }
  }, [selectedDb, fetchCollections]);

  useEffect(() => {
    if (selectedDb && selectedCollection) {
      const key = getStorageKey(selectedDb, selectedCollection);
      setParameters(parametersStore.current[key] || []);
      setPlotGroups(plotGroupsStore.current[key] || []);
      fetchCollectionData();
    } else {
      clearParametersOnCollectionChange();
    }
  }, [selectedDb, selectedCollection, fetchCollectionData]);

  useEffect(() => {
    updateCurrentData();
  }, [selectedDb, selectedCollection, isLiveModeActive, historicalData, liveDataStore, timeWindow, updateCurrentData]);

  const segmentationMeta = React.useMemo(() => {


    if (timeWindow === "ALL") {
      return { data: currentData, totalSegments: 1 };
    }

    if (!currentData || currentData.length === 0) {
      return { data: [], totalSegments: 0 };
    }

    const sortedByTime = [...currentData].sort(
      (a, b) => a.timestamp - b.timestamp
    );

    const hoursMap = {
      "2H": 2,
      "4H": 4,
      "8H": 8,
      "12H": 12,
      "24H": 24
    };

    const hours = hoursMap[timeWindow];
    const segmentDuration = hours * 60 * 60 * 1000;

    const startTime = sortedByTime[0].timestamp;
    const endTime = sortedByTime[sortedByTime.length - 1].timestamp;

    const totalSegments = Math.max(
      1,
      Math.ceil((endTime - startTime) / segmentDuration)
    );


    const segmentStart =
      startTime + currentSegmentIndex * segmentDuration;

    const segmentEnd = segmentStart + segmentDuration;

    const segmentData = sortedByTime.filter(
      d => d.timestamp >= segmentStart && d.timestamp < segmentEnd
    );

    return { data: segmentData, totalSegments };

  }, [currentData, timeWindow, currentSegmentIndex]);
  useEffect(() => {

    if (timeWindow === "ALL") return;

    if (currentSegmentIndex > segmentationMeta.totalSegments - 1) {
      setCurrentSegmentIndex(0);
    }

  }, [segmentationMeta.totalSegments]);



  useEffect(() => {
    if (isLiveModeActive && selectedDb) {
      startSSEForAllCollections();
    }
  }, [isLiveModeActive, selectedDb, startSSEForAllCollections]);

  useEffect(() => {
    setTimeWindow("ALL");
    setCurrentSegmentIndex(0);
  }, [selectedDb, selectedCollection]);


  const getFilteredDataByTime = useCallback((data) => {
    if (timeWindow === "ALL") return data;

    const hoursMap = {
      "2H": 2,
      "4H": 4,
      "8H": 8,
      "12H": 12,
      "24H": 24
    };

    const selectedHours = hoursMap[timeWindow];
    const now = Date.now();
    const cutoff = now - (selectedHours * 60 * 60 * 1000);

    return data.filter(d => d.timestamp >= cutoff);
  }, [timeWindow]);

  // Render selected charts
  const renderSelectedCharts = () => {
    return selectedChartIds.map(id => {
      const group = plotGroups.find(g => g.id === id);
      if (!group) return null;

      return (
        <ChartRenderer
          key={id}
          id={id}
          group={group}
          currentData={segmentationMeta.data}
          compareMode={compareMode}
          comparedGroupId={comparedGroupId}
          fullScreenChart={fullScreenChart}
          setFullScreenChart={setFullScreenChart}
          downloadChart={downloadChart}
          setSelectedChartIds={setSelectedChartIds}
          isLiveModeActive={isLiveModeActive}
          isStreaming={isStreaming}
          setCompareMode={setCompareMode}
          setComparedGroupId={setComparedGroupId}
          liveStartTime={liveStartTime}
          chartContainerRefs={chartContainerRefs}
          selectedCollection={selectedCollection}
          selectedDbName={selectedDb}
        />
      );
    });
  };

  return (

    <div className="min-h-screen bg-transparent text-white relative overflow-x-hidden">
      <StarsVideoBG />

      {showTutorialPrompt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 
                    p-8 rounded-2xl max-w-md w-full text-center 
                    border border-indigo-500 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">🚀 Mission Briefing</h2>

            <p className="text-gray-300 mb-6">
              Would you like a guided tour of Mission Control, or jump straight
              into live telemetry operations?
            </p>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  setShowTutorial(true);
                  setShowTutorialPrompt(false);
                }}
                className="px-5 py-3 bg-indigo-600 rounded-lg 
                     hover:bg-indigo-700 transition font-semibold"
              >
                Start Tutorial
              </button>

              <button
                onClick={() => {
                  localStorage.setItem('missionCompleted', 'skipped');
                  setShowTutorialPrompt(false);
                }}
                className="px-5 py-3 bg-gray-700 rounded-lg 
                     hover:bg-gray-600 transition font-semibold"
              >
                Jump In
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Live Mode Confirmation Dialog */}
      {liveConfirmationDialog && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="backdrop-blur-md rounded-2xl p-8 max-w-md w-full border"
            style={{
              borderColor: colors.status.success,
              background: colors.sidebar.bg
            }}>
            <h3 className="text-2xl font-bold mb-4" style={{ color: colors.status.success }}>
              🚀 Start Live Mode?
            </h3>
            <p className="text-gray-300 mb-6">
              Live mode will start streaming real-time data from NOW.
              Old data will not be included.
            </p>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setLiveConfirmationDialog(false)}
                className="flex-1 py-3 bg-gray-800/50 hover:bg-transparent rounded-lg transition border border-gray-600 hover:border-gray-400"
              >
                Cancel
              </button>
              <button
                onClick={confirmLiveMode}
                className="flex-1 py-3 rounded-lg transition border font-bold"
                style={{
                  background: colors.status.success + '20',
                  borderColor: colors.status.success,
                  color: colors.status.success
                }}
              >
                Start Live Mode
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 pt-16 md:pt-20 flex">
        <Sidebar
          databases={databases}
          collections={collections}
          selectedDb={selectedDb}
          setSelectedDb={setSelectedDb}
          selectedCollection={selectedCollection}
          setSelectedCollection={setSelectedCollection}
          isLiveModeActive={isLiveModeActive}
          startLiveMode={startLiveMode}
          stopLiveMode={stopLiveMode}
          navigate={navigate}
          fetchCollectionData={fetchCollectionData}
          loading={loading}
          parameters={parameters}
          plotGroups={plotGroups}
          currentData={currentData}
          liveStartTime={liveStartTime}
          connectionStatus={connectionStatus}
          isStreaming={isStreaming}
          liveDataStore={liveDataStore}
          getStorageKey={getStorageKey}
          onStartTutorial={() => setShowTutorial(true)}
        />

        <div className="flex-1 p-4 md:p-6 overflow-y-auto max-h-screen">
          {selectedDb && selectedCollection ? (
            <>
              <div className="mb-6 md:mb-8">
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4"
                  style={{
                    background: colors.headings.gradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}>
                  Satellite Telemetry Dashboard
                </h1>

                {/* Global Compare Mode Indicator */}
                {compareMode && (
                  <div className="mb-6 p-4 rounded-xl border animate-pulse" style={{
                    borderColor: '#8B5CF6',
                    background: 'rgba(139, 92, 246, 0.1)'
                  }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center mr-3">

                        </div>
                        <div>
                          <h3 className="font-bold" style={{ color: '#8B5CF6' }}>
                            COMPARE MODE ACTIVE
                          </h3>
                          <p className="text-sm" style={{ color: colors.plots.accent }}>
                            Comparing Regular vs DL Temperature for {
                              plotGroups.find(g => g.id === comparedGroupId)?.name || 'selected parameter'
                            }
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setCompareMode(false);
                          setComparedGroupId(null);
                        }}
                        className="px-4 py-2 rounded-lg hover:bg-transparent transition text-white border"
                        style={{
                          background: 'rgba(239, 68, 68, 0.2)',
                          borderColor: '#EF4444'
                        }}
                      >
                        Exit Compare Mode
                      </button>
                    </div>
                  </div>
                )}

                {/* Mode Indicator Card */}
                <div className="backdrop-blur-sm p-5 rounded-xl mb-8 border"
                  style={{
                    borderColor: isLiveModeActive ? colors.status.success : colors.cards.border,
                    background: colors.cards.bg
                  }}>
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-2"
                        style={{ color: colors.headings.sub }}>
                        {isLiveModeActive ? ' LIVE MODE ACTIVE' : ' HISTORICAL MODE'}
                      </h3>
                      <p className="text-sm" style={{ color: colors.charts.axis }}>
                        {isLiveModeActive
                          ? `Real-time streaming active for ${selectedDb}/${selectedCollection}.`
                          : `Viewing historical data from ${selectedDb}/${selectedCollection}`
                        }
                      </p>
                      {isLiveModeActive && (
                        <div className="flex items-center gap-2 mt-2">
                          <div className={`w-3 h-3 rounded-full ${isStreaming ? 'bg-green-500 animate-pulse' : connectionStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'}`}></div>
                          <span className="text-sm" style={{ color: colors.charts.axis }}>
                            {isStreaming ? 'Receiving live data' : `${connectionStatus}...`}
                          </span>
                        </div>
                      )}
                    </div>
                    {isLiveModeActive && (
                      <button
                        className="px-4 py-2 bg-cyan-700/50 backdrop-blur-md text-white font-semibold 
                           rounded-lg hover:bg-transparent transition shadow-md 
                           flex items-center justify-center gap-1.5
                           border border-cyan-400"
                        onClick={() => {
                          // You can add toggle functionality if needed
                        }}
                      >
                        ⚡ Live Gauges Active
                      </button>
                    )}
                  </div>
                </div>
              </div>


              <div className="mb-10">
                <h2 className="text-2xl lg:text-3xl font-bold text-center mb-8"
                  style={{ color: colors.plots.primary }}>
                  {isLiveModeActive ? ' LIVE Data Charts (From Live Start)' : ' Historical Data Charts'}
                  {isLiveModeActive && isStreaming && (
                    <span className="ml-3 text-sm px-3 py-1 rounded-full bg-red-500/20 text-red-300 animate-pulse">
                      LIVE STREAMING
                    </span>
                  )}
                </h2>




                {/* Multi-Select Dropdown */}
                <div className="backdrop-blur-md p-5 rounded-2xl mb-8 border border-gray-700 shadow-xl bg-gray-900/80">
                  <label className="block text-base font-semibold mb-3" style={{ color: colors.sidebar.accent }}>
                    Select Parameters / Subsystems
                  </label>
                  <select
                    data-tutorial="parameter-select"
                    multiple
                    value={selectedChartIds}
                    onChange={e => {
                      const vals = Array.from(e.target.selectedOptions, o => o.value);
                      setSelectedChartIds(vals);
                    }}
                    className="w-full p-3 bg-gray-950 border border-gray-600 rounded-xl text-white
                      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                      hover:border-blue-400 transition-all duration-200
                      scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-900"
                    style={{ height: '170px', fontSize: '0.95rem' }}
                  >
                    {plotGroups.map(g => (
                      <option
                        key={g.id}
                        value={g.id}
                        className="py-1.5 px-2 hover:bg-gray-800 rounded transition"
                      >
                        {g.name} ({g.type === 'status' ? 'Status' : 'Numeric'})
                      </option>

                    ))}
                  </select>
                  <div className="flex items-center justify-between mt-3 text-sm text-gray-400">
                    <span>
                      Hold Ctrl/Cmd • Showing: {selectedChartIds.length}
                    </span>
                    {selectedChartIds.length > 0 && (
                      <button
                        onClick={() => setSelectedChartIds([])}
                        className="px-3 py-1.5 bg-red-700/70 hover:bg-red-600 rounded-lg text-white transition"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                {/* Time Segmentation Dropdown */}
                <div className="backdrop-blur-md p-4 rounded-2xl mb-6 border border-gray-700 bg-gray-900/80">
                  <label className="block text-sm font-semibold mb-2 text-cyan-400">
                    Time Segmentation
                    <InfoTooltip
                      text={
                        <>
                          <p>Divides the entire dataset into fixed time blocks.</p>
                          <p>Example: 2H splits data into 2-hour segments.</p>
                          <p>Use arrows to move between segments.</p>
                        </>
                      }
                    />
                  </label>


                  <select
                    value={timeWindow}
                    onChange={(e) => setTimeWindow(e.target.value)}
                    className="w-full p-3 bg-gray-950 border border-gray-600 rounded-xl text-white
      focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                  >
                    <option value="ALL">Complete Data</option>
                    <option value="2H">2 Hours</option>
                    <option value="4H">4 Hours</option>
                    <option value="8H">8 Hours</option>
                    <option value="12H">12 Hours</option>
                    <option value="24H">24 Hours</option>
                  </select>
                </div>
                {timeWindow !== "ALL" && (
                  <div className="flex items-center gap-4 mt-4">

                    <button
                      disabled={currentSegmentIndex === 0}
                      onClick={() =>
                        setCurrentSegmentIndex(prev => Math.max(prev - 1, 0))
                      }
                      className="px-4 py-2 bg-gray-800 rounded-lg disabled:opacity-40"
                    >
                      ◀ Previous
                    </button>

                    <span className="text-gray-400">
                      Segment {currentSegmentIndex + 1} / {segmentationMeta.totalSegments}
                    </span>

                    <button
                      disabled={currentSegmentIndex >= segmentationMeta.totalSegments - 1}
                      onClick={() =>
                        setCurrentSegmentIndex(prev =>
                          Math.min(prev + 1, segmentationMeta.totalSegments - 1)
                        )
                      }
                      className="px-4 py-2 bg-gray-800 rounded-lg disabled:opacity-40"
                    >
                      Next ▶
                    </button>

                  </div>

                )}

                {/* Render Charts */}
                {loading ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 border-4 rounded-full animate-spin mx-auto mb-6"
                      style={{ borderColor: `${colors.buttons.primary.border} transparent ${colors.buttons.primary.border} ${colors.buttons.primary.border}` }} />
                    <p className="text-gray-300">Loading data…</p>
                  </div>
                ) : selectedChartIds.length > 0 ? (
                  <div className="space-y-8">
                    {renderSelectedCharts()}
                  </div>
                ) : (
                  <div className="text-center py-20 px-6 backdrop-blur-sm rounded-2xl border border-gray-700 bg-gray-900/40">
                    <h3 className="text-xl font-semibold mb-4" style={{ color: colors.plots.accent }}>
                      No Charts Selected
                    </h3>
                    <p className="text-gray-300 mb-3">
                      Pick parameters/subsystems from the dropdown above to view charts.
                    </p>
                    <p className="text-sm text-gray-500">
                      {isLiveModeActive
                        ? 'Live data is being collected – selected charts will show history from start.'
                        : 'Load or refresh data to populate options.'}
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="text-center py-20">
              <h2 className="text-2xl mb-4" style={{ color: colors.headings.main }}>
                Select a Database and Collection
              </h2>
              <p className="text-gray-300">Choose a database from the sidebar to begin</p>
            </div>
          )}
        </div>
      </div>
      <DriverTutorial isOpen={showTutorial} onComplete={handleTutorialComplete} />
    </div>
  );
};

export default VisualizationPage;