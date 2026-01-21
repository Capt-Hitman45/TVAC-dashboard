// import React from "react";
// import { Line } from "react-chartjs-2";
// import {
//   Chart as ChartJS,
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler,
// } from "chart.js";
// import zoomPlugin from "chartjs-plugin-zoom";

// ChartJS.register(
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler,
//   zoomPlugin
// );

// const NormalGraphs_Auto = ({ groupedParams, filteredData, timeRange, isFullScreen = false }) => {
//   // Different colors for different parameters
//   const parameterColors = [
//     "#ff6b35", "#ff8c42", "#f7b267", "#ffa500",
//     "#ff7f50", "#ffd700", "#00bfff", "#9370db",
//     "#32cd32", "#ff1493", "#00ced1", "#ff4500"
//   ];

//   const formatTime = (timeIst) => {
//     if (!timeIst) return "";
//     try {
//       return new Date(timeIst).toLocaleTimeString("en-IN", {
//         hour: "2-digit",
//         minute: "2-digit",
//         second: "2-digit",
//         hour12: false,
//       });
//     } catch {
//       return "";
//     }
//   };

//   // Create a chart for EACH parameter individually (not grouped)
//   const createParameterChart = (paramName, paramIndex) => {
//     const paramData = filteredData.filter((e) => e.parameter === paramName);
//     if (paramData.length === 0) return null;

//     const labels = paramData.map((e) => formatTime(e.time_ist));
//     const sampleEntry = paramData[0];
//     const minThreshold = sampleEntry?.min_threshold;
//     const maxThreshold = sampleEntry?.max_threshold;

//     // Check if parameter has numeric values
//     const values = paramData.map((e) => {
//       const val = e[paramName];
//       return val !== undefined && val !== null ? Number(val) : null;
//     }).filter((v) => v !== null && !isNaN(v));

//     if (values.length === 0) return null;

//     // Auto-scale Y-axis
//     let yMin = Math.min(...values);
//     let yMax = Math.max(...values);
    
//     if (minThreshold !== undefined && minThreshold !== null) {
//       yMin = Math.min(yMin, minThreshold);
//     }
//     if (maxThreshold !== undefined && maxThreshold !== null) {
//       yMax = Math.max(yMax, maxThreshold);
//     }
    
//     const padding = (yMax - yMin) * 0.1 || 1;
//     yMin -= padding;
//     yMax += padding;

//     // Create dataset for the parameter
//     const datasets = [
//       {
//         label: paramName,
//         data: paramData.map((e) => ({
//           x: formatTime(e.time_ist),
//           y: e[paramName] !== undefined ? Number(e[paramName]) : null,
//           tm_id: e.tm_id,
//           status: e.status,
//           time_ist: e.time_ist,
//           parameter: e.parameter,
//         })),
//         borderColor: parameterColors[paramIndex % parameterColors.length],
//         backgroundColor: parameterColors[paramIndex % parameterColors.length] + "20",
//         borderWidth: 3,
//         pointRadius: 3,
//         pointHoverRadius: 6,
//         tension: 0.3,
//         fill: true,
//       },
//     ];

//     // Add threshold lines if they exist
//     if (minThreshold !== undefined && minThreshold !== null) {
//       datasets.push({
//         label: `${paramName} Min`,
//         data: labels.map(() => minThreshold),
//         borderColor: "#10b981",
//         borderWidth: 2,
//         borderDash: [8, 4],
//         pointRadius: 0,
//         fill: false,
//       });
//     }

//     if (maxThreshold !== undefined && maxThreshold !== null) {
//       datasets.push({
//         label: `${paramName} Max`,
//         data: labels.map(() => maxThreshold),
//         borderColor: "#ef4444",
//         borderWidth: 2,
//         borderDash: [8, 4],
//         pointRadius: 0,
//         fill: false,
//       });
//     }

//     const chartData = { labels, datasets };
    
//     const options = {
//       responsive: true,
//       maintainAspectRatio: false,
//       interaction: { mode: "index", intersect: false },
//       plugins: {
//         title: { 
//           display: true, 
//           text: paramName, 
//           color: "#ffffff", 
//           font: { size: 16, weight: "bold" } 
//         },
//         legend: { 
//           display: true, 
//           position: "top", 
//           labels: { color: "#ffffff", font: { size: 12 } } 
//         },
//         tooltip: {
//           backgroundColor: "rgba(0,0,0,0.9)",
//           borderColor: parameterColors[paramIndex % parameterColors.length],
//           borderWidth: 1,
//           callbacks: {
//             label: (context) => {
//               const point = context.raw;
//               if (!point) return "";
//               const time = point.time_ist ? new Date(point.time_ist).toLocaleTimeString() : "";
//               const status = point.status ? ` | Status: ${point.status}` : "";
//               return [
//                 `Value: ${point.y?.toFixed(2)}`,
//                 `TM ID: ${point.tm_id}`,
//                 `Time: ${time}`,
//                 status
//               ].filter(Boolean);
//             },
//           },
//         },
//         zoom: { 
//           pan: { enabled: true, mode: "x" }, 
//           zoom: { wheel: { enabled: true }, pinch: { enabled: true }, mode: "x" } 
//         },
//       },
//       scales: {
//         x: {
//           ticks: { color: "#ffffff", maxTicksLimit: 10, maxRotation: 45, minRotation: 45 },
//           grid: { color: "rgba(255,255,255,0.1)" },
//           title: { display: true, text: "Time (IST)", color: "#ffffff", font: { size: 14 } },
//         },
//         y: {
//           min: yMin,
//           max: yMax,
//           ticks: { color: "#ffffff" },
//           grid: { color: "rgba(255,255,255,0.1)" },
//           title: { display: true, text: "Value", color: "#ffffff", font: { size: 14 } },
//         },
//       },
//     };

//     return (
//       <div
//         key={paramName}
//         className={`mb-8 p-4 rounded-xl ${
//           isFullScreen
//             ? "fixed inset-0 z-50 bg-black/95 p-8"
//             : "bg-white/5 backdrop-blur-sm border border-white/10 hover:border-orange-500/30 hover:shadow-orange-500/20"
//         }`}
//         style={{ height: isFullScreen ? "80vh" : "450px" }}
//       >
//         <Line data={chartData} options={options} />
//       </div>
//     );
//   };

//   // Since we're not grouping anymore, just render all parameters
//   const renderAllCharts = () => {
//     // Flatten all parameters from groups
//     const allParams = Object.values(groupedParams).flat();
    
//     if (allParams.length === 0) {
//       return (
//         <div className="text-center py-12 text-gray-400">
//           No parameters found to display.
//         </div>
//       );
//     }

//     return (
//       <div className="space-y-8">
//         {allParams.map((param, index) => createParameterChart(param, index))}
//       </div>
//     );
//   };

//   return (
//     <div className="w-full">
//       {renderAllCharts()}
//     </div>
//   );
// };

// export default NormalGraphs_Auto;