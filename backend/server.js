const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const app = express();
const server = http.createServer(app);

const multer = require("multer");
const upload = multer({
  limits: { fileSize: 200 * 1024 * 1024 } // 150MB
});


app.use(express.json({ limit: '200mb' })); // Increase from default 100kb to 50MB
app.use(express.urlencoded({ extended: true, limit: '200mb', extended: true }));

const isAllowedOrigin = (origin) => {
  if (!origin) return true; // allow same-origin / curl / server-side

  try {
    const url = new URL(origin);
    const host = url.hostname;

    // localhost
    if (host === 'localhost') return true;

    // 127.x.x.x
    if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;

    return false;
  } catch {
    return false;
  }
};

// ======================
// CORS Configuration - UPDATED
// ======================
app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      callback(null, true); // 🔥 echo exact origin
    } else {
      callback(new Error("CORS blocked"));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Last-Event-ID'],
  exposedHeaders: ['Content-Type', 'Cache-Control', 'Content-Length']
}));

// ======================
// MongoDB Connection
// ======================

const MONGO_CANDIDATES = [
  process.env.MONGO_URI,
  "mongodb://localhost:27017",
  "mongodb://mongodb:27017",                 // docker-compose mongo
  "mongodb://host.docker.internal:27017",    // host mongo (mac/win/linux)
].filter(Boolean);

let mongoClient = null;
let isMongoConnected = false;
let activeMongoUri = null;

async function connectMongoDB() {
  for (; ;) {
    for (const uri of MONGO_CANDIDATES) {
      try {
        console.log("🔌 Trying MongoDB:", uri);

        const client = new MongoClient(uri, {
          serverSelectionTimeoutMS: 3000,
        });

        await client.connect();

        mongoClient = client;
        isMongoConnected = true;
        activeMongoUri = uri;

        console.log("✅ MongoDB connected:", uri);
        return;
      } catch (err) {
        console.warn("❌ Failed:", uri);
      }
    }

    console.log("⏳ No MongoDB reachable, retrying in 3s...");
    await new Promise(r => setTimeout(r, 3000));
  }
}

connectMongoDB();




const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};


// ======================
// AI-style parameter ranking (deterministic)
// ======================
const rankParametersForReport = async (dbName, hours = 2) => {
  const db = mongoClient.db(dbName);
  const collections = await db.listCollections().toArray();

  const since = Date.now() - hours * 60 * 60 * 1000;
  const scores = {}; // { param: score }

  for (const { name: colName } of collections) {
    const coll = db.collection(colName);

    const docs = await coll.find({
      time_ist: { $exists: true }
    }).toArray();

    for (const raw of docs) {
      const d = processTelemetryDoc(raw);
      if (!d.parameter || !d.timestamp || d.timestamp < since) continue;

      const p = d.parameter;
      if (!scores[p]) scores[p] = 0;

      // 🔥 Threshold violations
      if (d.min_threshold != null && d.yValue < d.min_threshold) scores[p] += 5;
      if (d.max_threshold != null && d.yValue > d.max_threshold) scores[p] += 5;

      // 🔥 DL deviation
      if (d.deviation_c != null) scores[p] += Math.abs(d.deviation_c) * 0.5;

      // 🔥 Power instability
      if (d.power_w != null && d.power_w > 0) scores[p] += 0.1;

      // 🔥 Frequency (activity)
      scores[p] += 0.01;
    }
  }

  return Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .map(([param]) => param);
};



app.post('/api/report/save-pdf', upload.single("file"), async (req, res) => {

  try {
    const { dbName, collection, parameter, fileName } = req.body;
        // Log file size
    console.log(`📊 Uploaded file size: ${req.file?.buffer?.length || 0} bytes`);
    console.log(`📊 File size in MB: ${(req.file?.buffer?.length || 0) / (1024 * 1024)} MB`);
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file uploaded" });
    }

    const PROJECT_ROOT = process.cwd();
    const REPORT_ROOT = path.join(PROJECT_ROOT, 'telemetry-reports');

    const baseDir = path.join(
      REPORT_ROOT,
      dbName,
      collection,
      parameter.replace(/[^a-z0-9]/gi, '_')
    );

    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }

    const filePath = path.join(baseDir, fileName);

    fs.writeFileSync(filePath, req.file.buffer);

    console.log("✅ PDF saved:", filePath);

    res.json({
      success: true,
      path: filePath
    });

  } catch (err) {
    console.error("❌ Save failed:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});


// ======================
// Helper Functions
// ======================
const parseDate = (dateStr) => {
  if (!dateStr) return new Date();
  if (dateStr.includes('IST')) {
    return new Date(dateStr.replace(' IST', ''));
  }
  try {
    return new Date(dateStr);
  } catch {
    return new Date();
  }
};

// 🚨 NEW: Unified data processor (shared across endpoints for consistency)

// In your backend code, update the processTelemetryDoc function:

const processTelemetryDoc = (doc) => {
  const timestamp = parseDate(doc.time_ist);
  let parameterName = doc.parameter || doc.subsystem || 'unknown';
  let status = 'UNKNOWN';

  if (doc.status) status = String(doc.status).toUpperCase();
  else if (doc.heater_status) status = String(doc.heater_status).toUpperCase();
  else if (doc.state) status = String(doc.state).toUpperCase();

  // 🚨 NEW: Identify measurement type
  const measurementType = doc.measurement_type || 'temperature'; // default to temperature
  const unit = doc.unit || (measurementType === 'pressure' ? 'bar' : '°C');

  // 🚨 FIXED: Unified value extraction
  let numericValue = null;

  // Check based on measurement type first
  if (measurementType === 'pressure') {
    if (doc.value !== undefined) numericValue = Number(doc.value);
    else if (doc.pressure !== undefined) numericValue = Number(doc.pressure);
  } else if (measurementType === 'temperature') {
    if (doc.temperature_c !== undefined) numericValue = Number(doc.temperature_c);
    else if (doc.value !== undefined) numericValue = Number(doc.value);
  }
  // Then check for power-specific fields
  else if (doc.voltage_v !== undefined) numericValue = Number(doc.voltage_v);
  else if (doc.current_a !== undefined) numericValue = Number(doc.current_a);
  else if (doc.power_w !== undefined) numericValue = Number(doc.power_w);
  // Default fallback
  else if (doc.value !== undefined) numericValue = Number(doc.value);

  // 🚨 FIXED: Unified thresholds
  let minThreshold = null;
  let maxThreshold = null;
  if (doc.min_threshold !== undefined) minThreshold = Number(doc.min_threshold);
  else if (doc.min_limit !== undefined) minThreshold = Number(doc.min_limit);
  else if (doc.min_threshold_val !== undefined) minThreshold = Number(doc.min_threshold_val);
  if (doc.max_threshold !== undefined) maxThreshold = Number(doc.max_threshold);
  else if (doc.max_limit !== undefined) maxThreshold = Number(doc.max_limit);
  else if (doc.max_threshold_val !== undefined) maxThreshold = Number(doc.max_threshold_val);

  return {
    _id: doc._id.toString(),
    parameter: parameterName,
    subsystem: doc.subsystem || null,
    measurement_type: measurementType, // 🚨 NEW: Add measurement type
    unit: unit, // 🚨 NEW: Add unit
    value: numericValue,
    yValue: numericValue, // Unified for charts

    // 🚨 CRITICAL: Add DL temperature field
    dl_temperature_c: doc.dl_temperature_c !== undefined ? Number(doc.dl_temperature_c) : null,

    // 🚨 Also include other DL-related fields if they exist
    dl_parameter: doc.dl_parameter || null,
    dl_time_ist: doc.dl_time_ist || null,
    deviation_c: doc.deviation_c !== undefined ? Number(doc.deviation_c) : null,

    // Power-specific fields
    voltage_v: doc.voltage_v !== undefined ? Number(doc.voltage_v) : null,
    current_a: doc.current_a !== undefined ? Number(doc.current_a) : null,
    power_w: doc.power_w !== undefined ? Number(doc.power_w) : null,

    min_threshold: minThreshold,
    max_threshold: maxThreshold,
    timestamp: timestamp.getTime(),
    date: timestamp.toLocaleString(),
    status: status,
    heater_status: doc.heater_status || null,
    state: doc.state || null,
    sensor: doc.sensor || null,
    name: doc.name || null,
    time_ist: doc.time_ist,
  };
};

// ======================
// SSE Live Data Endpoint - UPDATED with connection limits
// ======================
// Track active SSE connections
const activeConnections = new Map();
const MAX_CONNECTIONS_PER_CLIENT = 3; // Limit connections per client IP
app.get('/api/telemetry/live', async (req, res) => {
  const { dbName, collection } = req.query;
  const clientIP = req.ip || req.connection.remoteAddress;
  if (!dbName || !collection) {
    return res.status(400).json({
      success: false,
      error: 'Database name and collection are required'
    });
  }
  // Check connection limits
  const clientConnections = activeConnections.get(clientIP) || new Set();
  if (clientConnections.size >= MAX_CONNECTIONS_PER_CLIENT) {
    console.log(`⚠️ Connection limit reached for ${clientIP}, rejecting new connection`);
    return res.status(429).json({
      success: false,
      error: 'Too many simultaneous connections. Please close some connections and try again.'
    });
  }
  console.log(`📡 SSE Connection established: ${dbName}/${collection} from ${clientIP}`);
  // Set SSE headers with proper CORS
  const origin = req.headers.origin;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  // Add connection to tracking
  const connectionId = `${dbName}/${collection}/${Date.now()}`;
  clientConnections.add(connectionId);
  activeConnections.set(clientIP, clientConnections);
  // Send initial connection message
  res.write(`data: ${JSON.stringify({
    type: 'connected',
    message: 'SSE Connection Established',
    connectionId: connectionId,
    timestamp: new Date().toISOString()
  })}\n\n`);
  // Send heartbeat every 10 seconds
  const heartbeatInterval = setInterval(() => {
    if (res.writableEnded || res.destroyed) {
      clearInterval(heartbeatInterval);
      return;
    }
    try {
      res.write(`data: ${JSON.stringify({
        type: 'heartbeat',
        timestamp: new Date().toISOString()
      })}\n\n`);
    } catch (err) {
      // Connection closed
    }
  }, 10000);
  let lastSeenId = null;
  let pollInterval = null;
  let isActive = true;
  const db = mongoClient.db(dbName);
  const coll = db.collection(collection);
  // Function to process and send data
  const sendProcessedData = (doc) => {
    if (!isActive || res.writableEnded || res.destroyed) return;
    try {
      const processedData = processTelemetryDoc(doc);  // 🚨 FIXED: Use unified processor
      res.write(`data: ${JSON.stringify({
        type: 'data',
        data: processedData,
        timestamp: new Date().toISOString(),
        collection: collection
      })}\n\n`);
    } catch (err) {
      console.error('Error processing data:', err);
    }
  };
  // Initial data fetch
  try {
    const initialDocs = await coll.find({})
      .sort({ time_ist: -1 })
      .limit(10)
      .toArray();
    initialDocs.reverse().forEach(doc => sendProcessedData(doc));
    if (initialDocs.length > 0) {
      lastSeenId = initialDocs[initialDocs.length - 1]._id;
    }
  } catch (err) {
    console.error('Initial fetch error:', err);
    if (isActive) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        message: 'Initial data fetch failed',
        error: err.message
      })}\n\n`);
    }
  }
  // Start polling for new data
  pollInterval = setInterval(async () => {
    if (!isActive || res.writableEnded || res.destroyed) {
      clearInterval(pollInterval);
      return;
    }
    try {
      const query = lastSeenId ? { _id: { $gt: lastSeenId } } : {};
      const newDocs = await coll.find(query)
        .sort({ time_ist: 1 })
        .limit(5)
        .toArray();
      if (newDocs.length > 0) {
        lastSeenId = newDocs[newDocs.length - 1]._id;
        newDocs.forEach(doc => sendProcessedData(doc));
      }
    } catch (err) {
      console.error('Polling error:', err);
      if (isActive && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({
          type: 'error',
          message: 'Polling failed',
          error: err.message
        })}\n\n`);
      }
    }
  }, 2000); // Poll every 2 seconds
  // Handle client disconnect
  const cleanup = () => {
    if (!isActive) return;
    isActive = false;
    if (pollInterval) clearInterval(pollInterval);
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    // Remove from active connections
    if (clientConnections.has(connectionId)) {
      clientConnections.delete(connectionId);
      if (clientConnections.size === 0) {
        activeConnections.delete(clientIP);
      } else {
        activeConnections.set(clientIP, clientConnections);
      }
    }
    console.log(`✅ SSE Connection cleaned up: ${connectionId}`);
  };
  req.on('close', () => {
    console.log(`❌ SSE Client disconnected: ${dbName}/${collection}`);
    cleanup();
    res.end();
  });
  req.on('error', (err) => {
    console.error('SSE connection error:', err.message);
    cleanup();
    res.end();
  });
  // Handle timeout
  res.setTimeout(300000, () => { // 5 minutes timeout
    console.log(`⏰ SSE Connection timeout: ${connectionId}`);
    cleanup();
    res.end();
  });
});

// ======================
// COMBINED SSE Endpoint - Single connection for all collections
// ======================
app.get('/api/telemetry/live-all', async (req, res) => {
  const { dbName } = req.query;
  const clientIP = req.ip || req.connection.remoteAddress;
  if (!dbName) {
    return res.status(400).json({
      success: false,
      error: 'Database name is required'
    });
  }
  console.log(`📡 Combined SSE Connection established for ${dbName} from ${clientIP}`);
  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  // Send initial connection message
  res.write(`data: ${JSON.stringify({
    type: 'connected',
    message: 'Combined SSE Connection Established',
    timestamp: new Date().toISOString()
  })}\n\n`);
  const heartbeatInterval = setInterval(() => {
    if (res.writableEnded || res.destroyed) {
      clearInterval(heartbeatInterval);
      return;
    }
    try {
      res.write(`data: ${JSON.stringify({
        type: 'heartbeat',
        timestamp: new Date().toISOString()
      })}\n\n`);
    } catch (err) {
      // Connection closed
    }
  }, 10000);
  let isActive = true;
  const db = mongoClient.db(dbName);
  let collectionPollers = new Map();
  // Get all collections
  try {
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(col => col.name);
    console.log(`📊 Found ${collectionNames.length} collections:`, collectionNames);
    // Function to poll a single collection
    const startCollectionPoller = async (collectionName) => {
      const coll = db.collection(collectionName);
      let lastSeenId = null;
      // Get initial data
      try {
        const initialDocs = await coll.find({})
          .sort({ time_ist: -1 })
          .limit(5)
          .toArray();
        initialDocs.reverse().forEach(doc => {
          if (!isActive) return;
          const processedData = processTelemetryDoc(doc);  // 🚨 FIXED: Use unified processor
          res.write(`data: ${JSON.stringify({
            type: 'data',
            data: processedData,
            timestamp: new Date().toISOString(),
            collection: collectionName
          })}\n\n`);
        });
        if (initialDocs.length > 0) {
          lastSeenId = initialDocs[initialDocs.length - 1]._id;
        }
      } catch (err) {
        console.error(`Error polling ${collectionName}:`, err);
      }
      // Start polling
      const pollerId = setInterval(async () => {
        if (!isActive || res.writableEnded) {
          clearInterval(pollerId);
          collectionPollers.delete(collectionName);
          return;
        }
        try {
          const query = lastSeenId ? { _id: { $gt: lastSeenId } } : {};
          const newDocs = await coll.find(query)
            .sort({ time_ist: 1 })
            .limit(5)  // 🚨 FIXED: Increased to 5 for better burst handling
            .toArray();
          if (newDocs.length > 0) {
            lastSeenId = newDocs[newDocs.length - 1]._id;
            newDocs.forEach(doc => {
              if (!isActive) return;
              const processedData = processTelemetryDoc(doc);  // 🚨 FIXED: Use unified processor
              res.write(`data: ${JSON.stringify({
                type: 'data',
                data: processedData,
                timestamp: new Date().toISOString(),
                collection: collectionName
              })}\n\n`);
            });
          }
        } catch (err) {
          console.error(`Polling error for ${collectionName}:`, err);
        }
      }, 3000); // Poll every 3 seconds per collection
      collectionPollers.set(collectionName, pollerId);
    };
    // Start pollers for all collections
    for (const collectionName of collectionNames) {
      await startCollectionPoller(collectionName);
      await new Promise(resolve => setTimeout(resolve, 100)); // Stagger startup
    }
  } catch (err) {
    console.error('Error getting collections:', err);
    res.write(`data: ${JSON.stringify({
      type: 'error',
      message: 'Failed to initialize collections',
      error: err.message
    })}\n\n`);
  }
  // Cleanup function
  const cleanup = () => {
    if (!isActive) return;
    isActive = false;
    clearInterval(heartbeatInterval);
    collectionPollers.forEach((pollerId, collectionName) => {
      clearInterval(pollerId);
    });
    collectionPollers.clear();
    console.log(`✅ Combined SSE Connection cleaned up for ${dbName}`);
  };
  req.on('close', () => {
    console.log(`❌ Combined SSE Client disconnected: ${dbName}`);
    cleanup();
    res.end();
  });
  req.on('error', (err) => {
    console.error('Combined SSE connection error:', err.message);
    cleanup();
    res.end();
  });
});

// ======================
// Regular API Endpoints
// ======================
app.get('/api/databases', async (req, res) => {
  try {
    if (!mongoClient) {
      return res.status(503).json({
        success: false,
        error: 'MongoDB not ready'
      });
    }

    const adminDb = mongoClient.db().admin();

    const databases = await adminDb.listDatabases();
    const userDatabases = databases.databases
      .filter(db => !['admin', 'local', 'config'].includes(db.name))
      .map(db => db.name);
    res.json({
      success: true,
      databases: userDatabases,
      mongoConnected: isMongoConnected
    });
  } catch (error) {
    console.error('Error fetching databases:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch databases',
      message: error.message,
      mongoConnected: isMongoConnected
    });
  }
});

app.get('/api/collections', async (req, res) => {
  try {
    const { dbName } = req.query;
    if (!dbName) {
      return res.status(400).json({
        success: false,
        error: 'Database name is required'
      });
    }
    const db = mongoClient.db(dbName);
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(col => col.name);
    res.json({
      success: true,
      collections: collectionNames
    });
  } catch (error) {
    console.error('Error fetching collections:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch collections',
      message: error.message
    });
  }
});

app.get('/api/telemetry', async (req, res) => {
  try {
    const { dbName, collection, limit } = req.query;

    if (!dbName || !collection) {
      return res.status(400).json({
        success: false,
        error: 'Database name and collection are required'
      });
    }

    const db = mongoClient.db(dbName);
    const coll = db.collection(collection);

    let cursor = coll.find({}).sort({ time_ist: 1 }); // oldest → newest

    // 🔥 If limit exists and > 0 → apply it (UI mode)
    if (limit && parseInt(limit) > 0) {
      cursor = cursor.limit(parseInt(limit));
    }

    const data = await cursor.toArray();

    const processedData = data.map(processTelemetryDoc);

    res.json({
      success: true,
      data: processedData,
      count: processedData.length
    });

  } catch (error) {
    console.error('Error fetching telemetry data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch telemetry data',
      message: error.message
    });
  }
});

app.get('/api/parameters', async (req, res) => {
  try {
    const { dbName, collection } = req.query;
    if (!dbName || !collection) {
      return res.status(400).json({
        success: false,
        error: 'Database name and collection are required'
      });
    }
    const db = mongoClient.db(dbName);
    const coll = db.collection(collection);
    const parameters = await coll.distinct('parameter');
    const subsystems = await coll.distinct('subsystem');
    const allParams = [...new Set([...parameters, ...subsystems])]
      .filter(p => p && typeof p === 'string')
      .sort();
    res.json({
      success: true,
      parameters: allParams,
      source: allParams.length > 0 ? 'database' : 'none'
    });
  } catch (error) {
    console.error('Error fetching parameters:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch parameters',
      message: error.message
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Telemetry API',
    version: '3.1.0',  // 🚨 Bumped version for fixes
    mongoConnected: isMongoConnected,
    mongoUri: activeMongoUri,
    activeConnections: Array.from(activeConnections.entries()).map(([ip, conns]) => ({
      ip,
      connections: conns.size
    })),
    endpoints: {
      sseSingle: '/api/telemetry/live?dbName=...&collection=...',
      sseCombined: '/api/telemetry/live-all?dbName=...',
      cors: {
        origin: 'true',
        methods: ['GET', 'POST', 'OPTIONS'],
        credentials: true
      }
    }
  });
});
// Add this to your backend routes

// Get parameter metadata including measurement types
app.get('/api/parameters/metadata', async (req, res) => {
  try {
    const { dbName, collection } = req.query;

    if (!dbName || !collection) {
      return res.status(400).json({
        success: false,
        error: 'Database name and collection are required'
      });
    }

    const db = mongoClient.db(dbName);
    const coll = db.collection(collection);

    // Get distinct parameters with their metadata
    const pipeline = [
      {
        $group: {
          _id: "$parameter",
          measurement_types: { $addToSet: "$measurement_type" },
          units: { $addToSet: "$unit" },
          count: { $sum: 1 },
          latest_timestamp: { $max: "$time_ist" },
          min_value: { $min: "$value" },
          max_value: { $max: "$value" }
        }
      },
      {
        $project: {
          parameter: "$_id",
          measurement_types: 1,
          units: 1,
          count: 1,
          latest_timestamp: 1,
          min_value: 1,
          max_value: 1,
          _id: 0
        }
      },
      { $sort: { parameter: 1 } }
    ];

    const parameters = await coll.aggregate(pipeline).toArray();

    res.json({
      success: true,
      parameters: parameters.map(p => ({
        ...p,
        // Determine if this is a pressure parameter
        is_pressure: p.measurement_types.includes('pressure') ||
          p.units.some(u => u && u.toLowerCase().includes('bar')) ||
          p.parameter.toLowerCase().includes('pressure'),
        // Determine if this is a temperature parameter
        is_temperature: p.measurement_types.includes('temperature') ||
          p.units.some(u => u && u.toLowerCase().includes('c')) ||
          p.parameter.toLowerCase().includes('temp')
      }))
    });

  } catch (error) {
    console.error('Error fetching parameter metadata:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch parameter metadata',
      message: error.message
    });
  }
});

// Endpoint specifically for pressure parameters
// In your backend server.js, add these routes:

// Get latest pressure reading
// In backend, ensure this endpoint exists:
app.get('/api/telemetry/pressure/latest', async (req, res) => {
  try {
    const { dbName, collection, parameter = "Tank pressure" } = req.query;

    if (!dbName || !collection) {
      return res.status(400).json({
        success: false,
        error: 'Database name and collection are required'
      });
    }

    const db = mongoClient.db(dbName);
    const coll = db.collection(collection);

    // Get latest tank pressure data
    const latest = await coll.findOne(
      {
        $or: [
          { parameter: "Tank pressure" },
          { parameter: "tank pressure" },
          { parameter: /tank.*pressure/i }
        ]
      },
      { sort: { time_ist: -1 } }
    );

    if (latest) {
      const processed = processTelemetryDoc(latest);
      res.json({
        success: true,
        data: processed
      });
    } else {
      // If no tank pressure found, get any pressure data
      const anyPressure = await coll.findOne(
        {
          $or: [
            { measurement_type: 'pressure' },
            { unit: { $regex: /bar/i } },
            { parameter: { $regex: /pressure/i } }
          ]
        },
        { sort: { time_ist: -1 } }
      );

      if (anyPressure) {
        const processed = processTelemetryDoc(anyPressure);
        res.json({
          success: true,
          data: processed
        });
      } else {
        res.json({
          success: true,
          data: { value: 0 }, // Default value
          message: 'No pressure data found'
        });
      }
    }
  } catch (error) {
    console.error('Error fetching pressure:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get pressure parameters metadata
app.get('/api/parameters/metadata', async (req, res) => {
  try {
    const { dbName, collection } = req.query;

    if (!dbName || !collection) {
      return res.status(400).json({
        success: false,
        error: 'Database name and collection are required'
      });
    }

    const db = mongoClient.db(dbName);
    const coll = db.collection(collection);

    const pipeline = [
      {
        $group: {
          _id: "$parameter",
          measurement_types: { $addToSet: "$measurement_type" },
          units: { $addToSet: "$unit" },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          parameter: "$_id",
          measurement_types: 1,
          units: 1,
          count: 1,
          _id: 0
        }
      },
      { $sort: { parameter: 1 } }
    ];

    const parameters = await coll.aggregate(pipeline).toArray();

    res.json({
      success: true,
      parameters: parameters.map(p => ({
        ...p,
        // Determine if this is a pressure parameter
        is_pressure:
          p.measurement_types.includes('pressure') ||
          p.units.some(u => u && u.toLowerCase().includes('bar')) ||
          p.parameter.toLowerCase().includes('pressure'),
        // Determine if this is a temperature parameter
        is_temperature:
          p.measurement_types.includes('temperature') ||
          p.units.some(u => u && u.toLowerCase().includes('c')) ||
          p.parameter.toLowerCase().includes('temp')
      }))
    });

  } catch (error) {
    console.error('Error fetching parameter metadata:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch parameter metadata',
      message: error.message
    });
  }
});

// ======================
// Start Server
// ======================
const PORT = 4000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Single SSE Endpoint: http://localhost:${PORT}/api/telemetry/live?dbName=...&collection=...`);
  console.log(`📡 Combined SSE Endpoint: http://localhost:${PORT}/api/telemetry/live-all?dbName=...`);
  console.log("📊 MongoDB URI loaded from environment");
  console.log(`🌐 CORS enabled for: (dynamic origin)`);
  console.log(`⚠️ Connection limit: ${MAX_CONNECTIONS_PER_CLIENT} per client`);
});