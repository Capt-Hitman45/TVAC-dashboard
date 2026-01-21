// src/components/visualization/DataProcessor.js
import { useCallback } from 'react';
import { colors } from './ChartUtils';

export const useDataProcessor = () => {
  // Process data for normal charts
  const processDataForChart = useCallback((group, currentData) => {
    if (!group || !group.parameters || group.parameters.length === 0 || currentData.length === 0) {
      return { sorted: [], groupData: [], thresholds: {} };
    }
    
    const param = group.parameters[0];
    const isPowerGroup = group.dataField !== undefined;

    let groupData;
    if (isPowerGroup) {
      groupData = currentData.filter(d => 
        d.parameter === param && d[group.dataField] !== undefined
      );
    } else {
      groupData = currentData.filter(d => d.parameter === param);
    }
    
    if (groupData.length === 0) {
      return { sorted: [], groupData: [], thresholds: {} };
    }
    
    const timeMap = {};
    groupData.forEach(d => {
      const timeKey = new Date(d.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      const uniqueKey = `${timeKey}_${d.timestamp}`;
      
      if (!timeMap[uniqueKey]) {
        timeMap[uniqueKey] = {
          time: timeKey,
          timestamp: d.timestamp,
          date: d.date || new Date(d.timestamp).toLocaleString(),
          dl_temperature_c: d.dl_temperature_c !== undefined && d.dl_temperature_c !== null 
            ? Number(d.dl_temperature_c) 
            : null
        };
      }
      
      let value;
      if (isPowerGroup) {
        value = d[group.dataField];
      } else {
        value = d.yValue ?? d.temperature_c ?? d.numeric_value ?? d.value ?? null;
      }

      timeMap[uniqueKey][group.id] = value;
      
      if (d.min_threshold !== null && d.min_threshold !== undefined) {
        timeMap[uniqueKey][`${group.id}_min`] = d.min_threshold;
      }
      if (d.max_threshold !== null && d.max_threshold !== undefined) {
        timeMap[uniqueKey][`${group.id}_max`] = d.max_threshold;
      }
      const statusVal =
      d.status_normalized ??
      d.status ??
      d.heater_status ??
      d.state ??
      'UNKNOWN';
      if (statusVal !== 'UNKNOWN') {
        timeMap[uniqueKey][`${group.id}_status`] = statusVal;
      }
    });
    
    let sorted = Object.values(timeMap).sort((a, b) => a.timestamp - b.timestamp);
    
    if (isPowerGroup) {
      return processPowerGroupData(sorted, group, groupData);
    }
    
    if (group.type === 'status') {
      return processStatusGroupData(sorted, param, groupData);
    }
    
    return processNumericGroupData(sorted, group, groupData);
  }, []);

  // Process data for compare mode
  const processDataForCompare = useCallback((group, currentData) => {
    if (!group || !group.parameters || group.parameters.length === 0 || currentData.length === 0) {
      return { sorted: [], groupData: [], stats: {} };
    }
    
    const param = group.parameters[0];
    const groupData = currentData.filter(d => d.parameter === param);
    
    if (groupData.length === 0) {
      return { sorted: [], groupData: [], stats: {} };
    }
    
    const timeMap = {};
    groupData.forEach(d => {
      const timeKey = new Date(d.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      const uniqueKey = `${timeKey}_${d.timestamp}`;
      
      if (!timeMap[uniqueKey]) {
        timeMap[uniqueKey] = {
          time: timeKey,
          timestamp: d.timestamp,
          date: d.date || new Date(d.timestamp).toLocaleString()
        };
      }
      
      const regularTemp = d.yValue ?? d.temperature_c ?? d.numeric_value ?? d.value ?? null;
      const dlTemp = d.dl_temperature_c !== undefined && d.dl_temperature_c !== null 
        ? Number(d.dl_temperature_c) 
        : null;
      
      timeMap[uniqueKey][`${group.id}_regular`] = regularTemp;
      timeMap[uniqueKey][`${group.id}_dl`] = dlTemp;
      
      if (regularTemp !== null && dlTemp !== null) {
        const deviation = regularTemp - dlTemp;
        timeMap[uniqueKey][`${group.id}_deviation`] = Math.abs(deviation).toFixed(2);
        timeMap[uniqueKey][`${group.id}_deviation_raw`] = deviation;
      }
    });
    
    let sorted = Object.values(timeMap).sort((a, b) => a.timestamp - b.timestamp);
    
    // Calculate statistics
    const stats = calculateComparisonStats(sorted, group.id);
    
    // Calculate Y-axis range
    const yAxisRange = calculateYAxisRange(sorted, group.id);
    
    return {
      sorted,
      groupData,
      stats,
      yAxisRange
    };
  }, []);

  // Helper functions
  const processPowerGroupData = (sorted, group, groupData) => {
    const allValues = sorted.map(d => d[group.id]).filter(v => v != null && !isNaN(v));
    
    let minValue = 0, maxValue = 1, padding = 0.1;
    if (allValues.length > 0) {
      minValue = Math.min(...allValues);
      maxValue = Math.max(...allValues);
      minValue = Math.floor(minValue * 100) / 100;
      maxValue = Math.ceil(maxValue * 100) / 100;
      padding = (maxValue - minValue) * 0.1 || 0.1;
    }
    
    let minThreshold = null;
    let maxThreshold = null;
    const dataWithThresholds = groupData.find(d =>
      d.min_threshold !== null || d.max_threshold !== null
    );
    
    if (dataWithThresholds) {
      minThreshold = dataWithThresholds.min_threshold;
      maxThreshold = dataWithThresholds.max_threshold;
    }
    
    const processed = sorted.map(d => {
      const value = d[group.id];
      let isBelowMin = false;
      let isAboveMax = false;
      
      if (value !== null && value !== undefined) {
        if (minThreshold !== null && value < minThreshold) isBelowMin = true;
        if (maxThreshold !== null && value > maxThreshold) isAboveMax = true;
      }
      
      return {
        ...d,
        [group.id + '_normal']: (!isBelowMin && !isAboveMax) ? value : null,
        [group.id + '_out_low']: isBelowMin ? value : null,
        [group.id + '_out_high']: isAboveMax ? value : null
        // [`${group.id}_min`]: minThreshold,
        // [`${group.id}_max`]: maxThreshold
      };
    });
    
    return {
      sorted: processed,
      groupData,
      thresholds: { min: minThreshold, max: maxThreshold },
      yAxisRange: { min: minValue - padding, max: maxValue + padding },
      isPowerGroup: true
    };
  };

  const processStatusGroupData = (sorted, param, groupData) => {
    const numericData = groupData.map(d => {
      const statusVal = d.status || d.heater_status || 'UNKNOWN';
      const strVal = String(statusVal).toLowerCase();
      let numericValue = 0;
      if (['on', 'normal'].includes(strVal)) numericValue = 1;
      else if (['boot', 'safe'].includes(strVal)) numericValue = 2;
      else if (['off'].includes(strVal)) numericValue = 0;
      else if (['critical'].includes(strVal)) numericValue = -1;
      return {
        ...d,
        numeric_value: numericValue,
        status_display: statusVal
      };
    });
    
    const timeMapStatus = {};
    numericData.forEach(d => {
      const timeKey = new Date(d.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      const uniqueKey = `${timeKey}_${d.timestamp}`;
      if (!timeMapStatus[uniqueKey]) {
        timeMapStatus[uniqueKey] = {
          time: timeKey,
          timestamp: d.timestamp,
          date: d.date || new Date(d.timestamp).toLocaleString()
        };
      }
      timeMapStatus[uniqueKey][param] = d.numeric_value;
      timeMapStatus[uniqueKey][`${param}_status`] = d.status_display;
    });
    
    return {
      sorted: Object.values(timeMapStatus).sort((a, b) => a.timestamp - b.timestamp),
      groupData: numericData,
      isStatusGroup: true
    };
  };

  const processNumericGroupData = (sorted, group, groupData) => {
    let minThreshold = null;
    let maxThreshold = null;
    
    const sortedGroupData = [...groupData].sort((a, b) => b.timestamp - a.timestamp);
    const recentWithThreshold = sortedGroupData.find(d =>
      d.min_threshold !== null || d.max_threshold !== null
    );
    
    if (recentWithThreshold) {
      minThreshold = recentWithThreshold.min_threshold;
      maxThreshold = recentWithThreshold.max_threshold;
    }
    
    const processed = sorted.map(d => {
      const value = d[group.id];
      // const dlValue = d.dl_temperature_c;
      
      // let isBelowMin = false;
      // let isAboveMax = false;
      
      // if (value !== null && value !== undefined) {
      //   if (minThreshold !== null && value < minThreshold) isBelowMin = true;
      //   if (maxThreshold !== null && value > maxThreshold) isAboveMax = true;
      // }
      
      return {
  ...d,
  [group.id]: value,
  // [`${group.id}_min`]: minThreshold,
  // [`${group.id}_max`]: maxThreshold,
  [`${group.id}_aboveMax`]: value != null && maxThreshold != null && value > maxThreshold,
  [`${group.id}_belowMin`]: value != null && minThreshold != null && value < minThreshold
};

    });
    
    return {
      sorted: processed,
      groupData,
      thresholds: { min: minThreshold, max: maxThreshold }
    };
  };

  const calculateComparisonStats = (sorted, groupId) => {
    const stats = {
      regularCount: sorted.filter(d => d[`${groupId}_regular`] !== null).length,
      dlCount: sorted.filter(d => d[`${groupId}_dl`] !== null).length,
      deviationValues: sorted.map(d => d[`${groupId}_deviation_raw`]).filter(v => v != null && !isNaN(v)),
      avgDeviation: null,
      maxDeviation: null,
      minDeviation: null
    };
    
    if (stats.deviationValues.length > 0) {
      stats.avgDeviation = (stats.deviationValues.reduce((a, b) => a + b, 0) / stats.deviationValues.length).toFixed(2);
      stats.maxDeviation = Math.max(...stats.deviationValues).toFixed(2);
      stats.minDeviation = Math.min(...stats.deviationValues).toFixed(2);
    }
    
    return stats;
  };

  const calculateYAxisRange = (sorted, groupId) => {
    const allValues = sorted.flatMap(d => [
      d[`${groupId}_regular`],
      d[`${groupId}_dl`]
    ]).filter(v => v != null && !isNaN(v));
    
    let minValue = 0, maxValue = 100, padding = 10;
    if (allValues.length > 0) {
      minValue = Math.min(...allValues);
      maxValue = Math.max(...allValues);
      minValue = Math.floor(minValue * 100) / 100;
      maxValue = Math.ceil(maxValue * 100) / 100;
      padding = (maxValue - minValue) * 0.1 || 1;
      padding = Math.round(padding * 100) / 100;
    }
    
    return { min: minValue - padding, max: maxValue + padding };
  };

  // Group parameters function
  const groupParameters = useCallback((params, data = [], collection) => {
    if (!params || params.length === 0) {
      return [];
    }

    const collectionLower = collection.toLowerCase();
    const isPowerCollection = collectionLower.includes('_power') || collectionLower.includes('_pwr');
    const isStsCollection = collectionLower.endsWith('_sts');

    if (isPowerCollection) {
      const powerGroups = [];
      const uniqueParams = [...new Set(data.map(d => d.parameter).filter(Boolean))];

      uniqueParams.forEach(param => {
        const paramData = data.filter(d => d.parameter === param);
        if (paramData.length === 0) return;

        powerGroups.push({
          id: `${param}_voltage`,
          name: `${param} - Voltage`,
          parameters: [param],
          type: 'numeric',
          dataField: 'voltage_v',
          unit: 'V',
          yAxisLabel: 'Voltage (V)',
          color: colors.charts.lineColors[0]
        });

        powerGroups.push({
          id: `${param}_current`,
          name: `${param} - Current`,
          parameters: [param],
          type: 'numeric',
          dataField: 'current_a',
          unit: 'A',
          yAxisLabel: 'Current (A)',
          color: colors.charts.lineColors[1]
        });

        powerGroups.push({
          id: `${param}_power`,
          name: `${param} - Power`,
          parameters: [param],
          type: 'numeric',
          dataField: 'power_w',
          unit: 'W',
          yAxisLabel: 'Power (W)',
          color: colors.charts.lineColors[2]
        });
      });

      return powerGroups;
    }

    const groups = [];
    params.forEach(param => {
      const paramData = data.filter(d => d.parameter === param);
      if (paramData.length === 0) return;

      const first = paramData[0];
      let groupType = 'unknown';
      
      if (isStsCollection && paramData.some(d => d.is_status)) {
        groupType = 'status';
      } else if (first.is_status) {
        groupType = 'status';
      } else if (first.is_numeric) {
        groupType = 'numeric';
      }

      if (groupType === 'unknown') return;

      const hasDL = paramData.some(d => d.dl_temperature_c !== null && d.dl_temperature_c !== undefined);

      groups.push({
        id: param,
        name: param,
        parameters: [param],
        type: groupType,
        hasDL
      });
    });

    return groups;
  }, []);

  return {
    processDataForChart,
    processDataForCompare,
    groupParameters
  };
};