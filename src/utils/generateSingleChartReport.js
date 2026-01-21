import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";

export const generateSingleChartReport = async ({
  group,
  sorted,
  thresholds,
  chartElement,
  dlChartElement,
  isLiveModeActive,
  liveStartTime,
  dbName,
  collection
}) => {
  if (!chartElement) {
    alert("Chart element missing");
    return;
  }

  if (
  typeof dbName !== "string" ||
  typeof collection !== "string" ||
  !dbName ||
  !collection
) {
  console.error("❌ Missing dbName or collection", { dbName, collection });
  alert("Please select database and collection before generating report");
  return;
}

  const pdf = new jsPDF("p", "mm", "a4");
  
  const writeParagraph = (pdf, text, x, y, maxWidth, lineHeight = 1.6) => {
  const lines = pdf.splitTextToSize(text, maxWidth);
  pdf.text(lines, x, y, { lineHeightFactor: lineHeight });
  return y + lines.length * pdf.getLineHeight() * lineHeight;
};

  // =========================
// PDF STYLE DEFINITIONS
// =========================
const styles = {
  heading: () => {
    pdf.setFont("Times", "Bold");
pdf.setFontSize(20);
pdf.setTextColor(0, 0, 128);

  },
  subHeading: () => {
    pdf.setFont("Times", "Bold");
pdf.setFontSize(14);
pdf.setTextColor(0, 102, 204);

  },
  body: () => {
    pdf.setFont("Times", "Normal");
pdf.setFontSize(11);
pdf.setTextColor(0, 0, 0);

  },
  meta: () => {
    pdf.setFont("Times", "Normal");
pdf.setFontSize(10);
pdf.setTextColor(90, 90, 90);
  }
};

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  const marginX = 10;
  const marginY = 20;
  const usableWidth = pageWidth - marginX * 2;
  const usableHeight = pageHeight - marginY - 10;
  

  // =========================
  // PAGE 1 — NORMAL CHART WITH ANALYSIS
  // =========================
  
  // Calculate statistics
  const values = sorted.map(d => d[group.id]).filter(v => v != null && !isNaN(v));
  let stats = {};
  
  if (values.length > 0) {
    stats = {
      min: Math.min(...values).toFixed(2),
      max: Math.max(...values).toFixed(2),
      avg: (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2),
      count: values.length,
      anomalies: []
    };
  }

  // Check for threshold violations
  if (thresholds) {
    sorted.forEach(d => {
      const val = d[group.id];
      if (val == null) return;
      
      if (thresholds.min != null && val < thresholds.min) {
        stats.anomalies.push({
          time: d.date || d.time,
          value: val.toFixed(2),
          type: 'Below Min',
          threshold: thresholds.min.toFixed(2)
        });
      }
      
      if (thresholds.max != null && val > thresholds.max) {
        stats.anomalies.push({
          time: d.date || d.time,
          value: val.toFixed(2),
          type: 'Above Max',
          threshold: thresholds.max.toFixed(2)
        });
      }
    });
  }

  // CAPTURE MAIN CHART - WITH PROPER BACKGROUND
  const normalCanvas = await html2canvas(chartElement, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#0f172a", // Dark blue-gray background
    logging: false,
    onclone: (clonedDoc) => {
      // Force background for all chart elements
      const chartContainer = clonedDoc.querySelector('[data-chart-type]');
      if (chartContainer) {
        chartContainer.style.background = '#0f172a';
      }
    }
  });

  const normalImg = normalCanvas.toDataURL("image/png");

  // Calculate image dimensions
  let renderWidth = usableWidth;
  let renderHeight = (normalCanvas.height * usableWidth) / normalCanvas.width;

  if (renderHeight > usableHeight * 0.7) {
    renderHeight = usableHeight * 0.7;
    renderWidth = (normalCanvas.width * usableHeight * 0.7) / normalCanvas.height;
  }

  // HEADER
  styles.heading();
pdf.text(`${group.name} – Telemetry Analysis Report`, pageWidth / 2, 15, {
  align: "center"
});

  styles.meta();
pdf.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 10, 25, {
  align: "right"
});
pdf.text(`Mode: ${isLiveModeActive ? "LIVE" : "HISTORICAL"}`, marginX, 25);

  pdf.text(`Mode: ${isLiveModeActive ? "LIVE" : "HISTORICAL"}`, marginX, 25);
  
  if (isLiveModeActive && liveStartTime) {
    pdf.text(`Live started: ${new Date(liveStartTime).toLocaleString()}`, marginX, 32);
  }

  // ADD CHART IMAGE
  const chartY = marginY + 15;
  
  pdf.addImage(normalImg, "PNG", marginX, chartY, renderWidth, renderHeight);

  // STATISTICS SECTION
  let yPosition = chartY + renderHeight + 15;
  
  if (values.length > 0) {
    styles.subHeading();
pdf.text("Data Statistics", marginX, yPosition);
    yPosition += 8;
    
    pdf.setFontSize(10);
    pdf.setTextColor(156, 163, 175);
    
    pdf.setFontSize(10);
    pdf.setTextColor(156, 163, 175); // Gray
    
    pdf.text(`Minimum Value: ${stats.min}`, marginX, yPosition);
    yPosition += 7;
    pdf.text(`Maximum Value: ${stats.max}`, marginX, yPosition);
    yPosition += 7;
    pdf.text(`Average Value: ${stats.avg}`, marginX, yPosition);
    yPosition += 7;
    pdf.text(`Data Points: ${stats.count}`, marginX, yPosition);
    yPosition += 10;
  }

  // THRESHOLD ANALYSIS
  if (thresholds) {
    styles.subHeading();
pdf.text("Threshold Statistics", marginX, yPosition);
    yPosition += 8;
    
    pdf.setFontSize(10);
    pdf.setTextColor(156, 163, 175);
    
    if (thresholds.min !== undefined && thresholds.min !== null) {
      pdf.text(`Minimum Threshold: ${thresholds.min.toFixed(2)}`, marginX, yPosition);
      yPosition += 7;
    }
    
    if (thresholds.max !== undefined && thresholds.max !== null) {
      pdf.text(`Maximum Threshold: ${thresholds.max.toFixed(2)}`, marginX, yPosition);
      yPosition += 7;
    }
    yPosition += 5;
  }

  if (values.length > 0) {
  let normalAnalysisY = yPosition;

 styles.body();

 const normalAnalysisParagraph = `
The normal telemetry data for the parameter "${group.name}" was examined over the selected observation interval to assess its operational stability, dynamic range, and compliance with configured limits. During this period, the parameter exhibited a minimum recorded value of ${stats.min} and a maximum recorded value of ${stats.max}, with an average operating level of ${stats.avg}. This spread reflects the natural variation of the parameter under the prevailing system conditions.

The average value indicates the dominant operating region around which the parameter remained stable for most of the duration. Short-term fluctuations observed around this average are expected in normal operation and may be attributed to environmental effects, subsystem activity, or control-loop responses.

${
  thresholds
    ? `Threshold limits were applied to evaluate operational compliance. The lower threshold was configured at ${
        thresholds.min != null ? thresholds.min.toFixed(2) : "N/A"
      }, while the upper threshold was set at ${
        thresholds.max != null ? thresholds.max.toFixed(2) : "N/A"
      }. Any excursions beyond these boundaries represent departures from the nominal operating envelope and are treated as potential anomalies. Such events warrant further correlation with system events or subsystem transitions.`
    : `No explicit threshold limits were defined for this parameter during the analysis window. In such cases, the observed minimum and maximum values serve as empirical bounds for understanding the parameter’s natural operating range.`
}

Overall, the normal telemetry profile establishes a baseline representation of the parameter’s expected behavior. This baseline is critical for trend monitoring, anomaly detection, and for serving as a reference during comparative analysis with DL telemetry and future operational cycles.
`.trim();

const estimatedLines = pdf.splitTextToSize(
  normalAnalysisParagraph,
  usableWidth
).length;

const estimatedHeight =
  estimatedLines * pdf.getLineHeight() * 1.7;

// 🔴 ADD THIS CHECK
if (yPosition + estimatedHeight > pageHeight - marginY) {
  pdf.addPage();
  yPosition = marginY;
}

// ✅ NOW WRITE SAFELY
yPosition = writeParagraph(
  pdf,
  normalAnalysisParagraph,
  marginX,
  yPosition,
  usableWidth,
  1.7
);

yPosition += 10;


pdf.setFontSize(11);
pdf.setTextColor(0, 0, 0);

yPosition = writeParagraph(
  pdf,
  normalAnalysisParagraph,
  marginX,
  yPosition,
  usableWidth,
  1.7
);

yPosition += 10; // breathing space after paragraph

  }

  // ANOMALIES TABLE
  if (stats.anomalies && stats.anomalies.length > 0) {
    pdf.setFont("Times-Bold");
pdf.setFontSize(13);
pdf.setTextColor(180, 0, 0);

if (yPosition > pageHeight - 60) {
  pdf.addPage();
  yPosition = marginY;
}

pdf.text("Threshold Violations Detected", marginX, yPosition);
    yPosition += 8;
    
    // Create table data
    const tableData = stats.anomalies.map(anomaly => [
      anomaly.time,
      anomaly.value,
      anomaly.type,
      anomaly.threshold
    ]);
    
    autoTable(pdf, {
      startY: yPosition,
      head: [['Time', 'Value', 'Type', 'Threshold']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [59, 130, 246], // Blue
        textColor: [255, 255, 255],
        fontSize: 9
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [75, 85, 99] // Gray
      },
      margin: { left: marginX, right: marginX }
    });
    
    yPosition = pdf.lastAutoTable.finalY + 10;
  }

// =========================
// PAGE 2+ — DL COMPARE CHART (CANVAS SLICING – FINAL FIX)
// =========================
pdf.addPage();
styles.heading();
pdf.text("DL Telemetry Comparison", pageWidth / 2, 20, {
  align: "center"
});
yPosition += 10; 

if (dlChartElement && group.hasDL) {
  await new Promise(r => setTimeout(r, 400));

  const dlCanvas = await html2canvas(dlChartElement, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#0f172a",
    logging: false
  });

  const pdfImgWidth = usableWidth;
  const headerHeight = 35; 
  styles.meta();
pdf.text(
  "Comparison of Normal vs DL Telemetry",
  pageWidth / 2,
  28,
  { align: "center" }
);
  // title + spacing
const footerMargin = 10;
const pdfPageHeight = pageHeight - headerHeight - footerMargin;


  // scale factor: canvas px -> pdf mm
  const scale = pdfImgWidth / dlCanvas.width;
  const pageHeightPx = pdfPageHeight / scale;

  let remainingHeightPx = dlCanvas.height;
let offsetY = 0;
let pageIndex = 0;

while (remainingHeightPx > 0) {
  // pdf.addPage();

  const sliceCanvas = document.createElement("canvas");
  sliceCanvas.width = dlCanvas.width;
  sliceCanvas.height = Math.min(pageHeightPx, remainingHeightPx);

  const ctx = sliceCanvas.getContext("2d");
  ctx.drawImage(
    dlCanvas,
    0,
    offsetY,
    dlCanvas.width,
    sliceCanvas.height,
    0,
    0,
    dlCanvas.width,
    sliceCanvas.height
  );

  const sliceImg = sliceCanvas.toDataURL("image/png");
  const sliceHeightMm = sliceCanvas.height * scale;

  pdf.addImage(
    sliceImg,
    "PNG",
    marginX,
    headerHeight,
    pdfImgWidth,
    sliceHeightMm
  );

  remainingHeightPx -= sliceCanvas.height;
  offsetY += sliceCanvas.height;
}
pdf.addPage();

styles.heading();
pdf.text("DL vs Normal Deviation Summary", pageWidth / 2, 20, {
  align: "center"
});

  // =========================
// DL DEVIATION ANALYSIS
// =========================
console.log("DL sample row:", sorted.find(d => d.dl_temperature_c != null));

const deviationData = sorted.filter(
  d => d[group.id] != null && d.dl_temperature_c != null
);

if (deviationData.length > 0) {
  const deviations = deviationData.map(d => ({
    time: d.date || d.time,
    diff: Math.abs(d[group.id] - d.dl_temperature_c)
  }));

  const minPoint = deviations.reduce((a, b) => (a.diff < b.diff ? a : b));
  const maxPoint = deviations.reduce((a, b) => (a.diff > b.diff ? a : b));
  const avgDev =
    deviations.reduce((sum, d) => sum + d.diff, 0) / deviations.length;

  let y = 35;

  styles.body();

const paragraph = `
A detailed comparative analysis was performed between the normal telemetry data and the corresponding DL telemetry for the parameter "${group.name}". This comparison focuses on identifying deviations that may arise due to processing differences, sensor behavior, or data path variations between the two telemetry sources.

The analysis revealed that the maximum deviation observed was ${maxPoint.diff.toFixed(
  3
)} °C, occurring at ${maxPoint.time}. This point represents the highest divergence between normal and DL telemetry during the observation period and may indicate a transient operational event or measurement offset requiring closer examination.

Conversely, the minimum deviation recorded was ${minPoint.diff.toFixed(
  3
)} °C at ${minPoint.time}, reflecting the point of closest alignment between the two datasets. Such instances demonstrate periods where both telemetry sources exhibit consistent behavior.

Across the full comparison window, the average deviation was calculated to be ${avgDev.toFixed(
  3
)} °C. This average offset provides an overall measure of consistency between the normal and DL telemetry streams and can be used as a reference metric for long-term performance evaluation.

Collectively, this deviation analysis helps quantify the reliability of DL telemetry relative to the normal telemetry baseline and supports informed decision-making during system validation and operational assessment.
`.trim();

y = writeParagraph(pdf, paragraph, marginX, y, usableWidth, 1.7);
}
}


  // =========================
  // SAVE PDF
  // =========================
const ts = new Date()
  .toISOString()
  .replace(/[:.]/g, '-')
  .replace('T', '_')
  .slice(0, 19);

const filename = `${group.name
  .replace(/[^a-z0-9]/gi, '_')
  .toLowerCase()}_${ts}_report.pdf`;
  const pdfBlob = pdf.output('blob');
  // pdf.save(filename);

const reader = new FileReader();

reader.onloadend = async () => {
  const res = await fetch('http://localhost:4000/api/report/save-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dbName,
      collection,
      parameter: group.name,
      fileName: filename,
      pdfBase64: reader.result
    })
  });

  const data = await res.json();
  console.log('📄 PDF SAVE RESPONSE:', data);

  if (!data.success) {
    alert('PDF save failed: ' + data.error);
  } else {
    alert('PDF saved to:\n' + data.path);
  }
};

reader.readAsDataURL(pdfBlob);

};