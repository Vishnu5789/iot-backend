const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS Configuration with allowed origins from .env
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
  : ['http://localhost:3000'];

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Firebase configuration
const FIREBASE_URL = process.env.FIREBASE_DATABASE_URL;
const FIREBASE_SECRET = process.env.FIREBASE_SECRET;

// Emergency sound types
const EMERGENCY_TYPES = {
  GUNSHOT: 'gunshot',
  GLASS_BREAKING: 'glass_breaking',
  SCREAM: 'scream',
  CRY: 'cry',
  EXPLOSION: 'explosion',
  LOUD_UNUSUAL: 'loud_unusual_noise',
  NORMAL: 'normal'
};

// Emergency severity levels
const SEVERITY_LEVELS = {
  CRITICAL: 'critical',    // Gunshot, Explosion
  HIGH: 'high',           // Scream, Glass Breaking
  MEDIUM: 'medium',       // Loud unusual noise
  LOW: 'low',             // Cry
  NONE: 'none'           // Normal sounds
};

// Determine emergency severity
function getEmergencySeverity(emergencyType) {
  switch (emergencyType) {
    case EMERGENCY_TYPES.GUNSHOT:
    case EMERGENCY_TYPES.EXPLOSION:
      return SEVERITY_LEVELS.CRITICAL;
    case EMERGENCY_TYPES.SCREAM:
    case EMERGENCY_TYPES.GLASS_BREAKING:
      return SEVERITY_LEVELS.HIGH;
    case EMERGENCY_TYPES.LOUD_UNUSUAL:
      return SEVERITY_LEVELS.MEDIUM;
    case EMERGENCY_TYPES.CRY:
      return SEVERITY_LEVELS.LOW;
    default:
      return SEVERITY_LEVELS.NONE;
  }
}

// Store emergency alert in Firebase
async function storeEmergencyAlert(alertData) {
  try {
    const response = await axios.post(
      `${FIREBASE_URL}/emergency_alerts.json?auth=${FIREBASE_SECRET}`,
      alertData
    );
    return response.data;
  } catch (error) {
    console.error('Error storing emergency alert:', error.message);
    throw error;
  }
}

// Get all sound data (adapted for raw samples structure)
app.get('/api/sound-data', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    
    // Try to get from processed sound_data first
    let response = await axios.get(
      `${FIREBASE_URL}/sound_data.json?auth=${FIREBASE_SECRET}&orderBy="$key"&limitToLast=${limit}`
    );

    // If no processed data, get raw samples and process them
    if (!response.data || Object.keys(response.data).length === 0) {
      const rawResponse = await axios.get(`${FIREBASE_URL}.json?auth=${FIREBASE_SECRET}`);
      
      if (rawResponse.data && rawResponse.data.samples) {
        // Calculate volume from current samples
        const volume = calculateVolumeFromSamples(rawResponse.data.samples);
        
        // Return single data point
        const dataArray = [{
          id: 'current',
          volume: parseFloat(volume.toFixed(2)),
          timestamp: rawResponse.data.timestamp || Date.now(),
          sampleRate: rawResponse.data.sample_rate,
          samplesCount: rawResponse.data.samples.length
        }];
        
        return res.json({
          success: true,
          data: dataArray,
          count: dataArray.length,
          note: 'Data calculated from raw samples'
        });
      }
    }

    if (response.data) {
      // Convert object to array
      const dataArray = Object.entries(response.data).map(([key, value]) => ({
        id: key,
        ...value
      }));
      
      res.json({
        success: true,
        data: dataArray,
        count: dataArray.length
      });
    } else {
      res.json({
        success: true,
        data: [],
        count: 0
      });
    }
  } catch (error) {
    console.error('Error fetching sound data:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sound data',
      message: error.message
    });
  }
});

// Get latest sound data (from raw samples)
app.get('/api/sound-data/latest', async (req, res) => {
  try {
    // Get raw samples data from Firebase root
    const url = `${FIREBASE_URL}.json?auth=${FIREBASE_SECRET}`;
    console.log('Fetching from:', url);
    
    const response = await axios.get(url);
    console.log('Firebase response:', JSON.stringify(response.data, null, 2));

    if (response.data) {
      // Check if we have samples array
      if (response.data.samples && Array.isArray(response.data.samples)) {
        // Calculate volume from samples
        const volume = calculateVolumeFromSamples(response.data.samples);
        
        const latestData = {
          id: 'current',
          volume: parseFloat(volume.toFixed(2)),
          timestamp: response.data.timestamp || Date.now(),
          sampleRate: response.data.sample_rate || 0,
          samplesCount: response.data.samples.length
        };
        
        console.log('Processed data:', latestData);
        
        return res.json({
          success: true,
          data: latestData,
          note: 'Volume calculated from raw samples using RMS'
        });
      } else {
        console.log('No samples array found in response');
        return res.json({
          success: true,
          data: null,
          debug: {
            hasData: !!response.data,
            hasSamples: !!(response.data && response.data.samples),
            isArray: !!(response.data && response.data.samples && Array.isArray(response.data.samples)),
            keys: response.data ? Object.keys(response.data) : []
          }
        });
      }
    } else {
      console.log('No data in Firebase response');
      res.json({
        success: true,
        data: null,
        debug: {
          message: 'No data found in Firebase',
          url: url
        }
      });
    }
  } catch (error) {
    console.error('Error fetching latest sound data:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch latest sound data',
      message: error.message,
      details: error.response ? error.response.data : null
    });
  }
});

// Detect emergency sound with AI
app.post('/api/detect-emergency', async (req, res) => {
  try {
    const { soundData } = req.body;

    if (!soundData || !Array.isArray(soundData) || soundData.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid sound data provided'
      });
    }

    // Calculate statistics
    const volumes = soundData.map(d => d.volume);
    const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const maxVolume = Math.max(...volumes);
    const minVolume = Math.min(...volumes);

    // Prepare data for OpenAI emergency detection
    const prompt = `You are an AI-powered Emergency Sound Detection System. Analyze the following sound data and determine if it represents an emergency situation.

SOUND DATA:
- Data Points: ${soundData.length}
- Average Volume: ${avgVolume.toFixed(2)}
- Maximum Volume: ${maxVolume.toFixed(2)}
- Minimum Volume: ${minVolume.toFixed(2)}
- Volume Range: ${(maxVolume - minVolume).toFixed(2)}

Recent readings (last 10):
${soundData.slice(-10).map(d => `Volume: ${d.volume.toFixed(2)}, Timestamp: ${d.timestamp}ms`).join('\n')}

EMERGENCY TYPES TO DETECT:
1. GUNSHOT - Sudden, extremely loud spike (4000-6000+)
2. GLASS_BREAKING - Sharp, high-pitched sound with sudden increase (2500-4000)
3. SCREAM - Loud, sustained high volume with variations (2000-3500)
4. CRY - Moderate to high volume, rhythmic pattern (1500-2500)
5. EXPLOSION - Extremely loud, sudden massive spike (5000+)
6. LOUD_UNUSUAL_NOISE - Sudden unusual loud sound (3000-5000)
7. NORMAL - Regular environmental sounds (< 2000)

ANALYZE AND RESPOND IN THIS EXACT JSON FORMAT:
{
  "emergencyType": "one of: gunshot, glass_breaking, scream, cry, explosion, loud_unusual_noise, normal",
  "isEmergency": true or false,
  "confidence": "0-100 percentage",
  "description": "Brief description of what was detected",
  "recommendedAction": "What action should be taken",
  "reasoning": "Why you classified it this way"
}

Be accurate and err on the side of caution for emergencies.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert AI emergency sound detection system. You analyze sound patterns to identify dangerous situations like gunshots, screams, explosions, glass breaking, and other emergencies. Always respond in valid JSON format."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 600
    });

    const aiResponse = completion.choices[0].message.content;
    
    // Parse AI response
    let detectionResult;
    try {
      // Try to extract JSON from the response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        detectionResult = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      detectionResult = {
        emergencyType: EMERGENCY_TYPES.NORMAL,
        isEmergency: false,
        confidence: 50,
        description: 'Unable to parse AI response',
        recommendedAction: 'Manual review recommended',
        reasoning: aiResponse
      };
    }

    const severity = getEmergencySeverity(detectionResult.emergencyType);

    // If emergency detected, store alert in Firebase
    if (detectionResult.isEmergency) {
      const alertData = {
        timestamp: new Date().toISOString(),
        detectedAt: Date.now(),
        emergencyType: detectionResult.emergencyType,
        severity: severity,
        confidence: detectionResult.confidence,
        description: detectionResult.description,
        recommendedAction: detectionResult.recommendedAction,
        soundData: {
          avgVolume: avgVolume.toFixed(2),
          maxVolume: maxVolume.toFixed(2),
          minVolume: minVolume.toFixed(2),
          dataPoints: soundData.length
        },
        status: 'active'
      };

      try {
        const firebaseResult = await storeEmergencyAlert(alertData);
        console.log(`🚨 EMERGENCY ALERT STORED: ${detectionResult.emergencyType.toUpperCase()} - ${severity.toUpperCase()}`);
        detectionResult.alertId = firebaseResult.name;
      } catch (error) {
        console.error('Failed to store alert:', error.message);
      }
    }

    res.json({
      success: true,
      detection: {
        ...detectionResult,
        severity: severity,
        timestamp: new Date().toISOString()
      },
      statistics: {
        dataPoints: soundData.length,
        avgVolume: avgVolume.toFixed(2),
        maxVolume: maxVolume.toFixed(2),
        minVolume: minVolume.toFixed(2)
      }
    });

  } catch (error) {
    console.error('Error detecting emergency:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to detect emergency',
      message: error.message
    });
  }
});

// Get emergency alerts
app.get('/api/emergency-alerts', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const status = req.query.status; // active, resolved, all

    let url = `${FIREBASE_URL}/emergency_alerts.json?auth=${FIREBASE_SECRET}&orderBy="$key"&limitToLast=${limit}`;
    
    const response = await axios.get(url);

    if (response.data) {
      let dataArray = Object.entries(response.data).map(([key, value]) => ({
        id: key,
        ...value
      }));

      // Filter by status if provided
      if (status && status !== 'all') {
        dataArray = dataArray.filter(alert => alert.status === status);
      }

      // Sort by timestamp (most recent first)
      dataArray.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      res.json({
        success: true,
        alerts: dataArray,
        count: dataArray.length
      });
    } else {
      res.json({
        success: true,
        alerts: [],
        count: 0
      });
    }
  } catch (error) {
    console.error('Error fetching emergency alerts:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch emergency alerts',
      message: error.message
    });
  }
});

// Get active emergency alerts
app.get('/api/emergency-alerts/active', async (req, res) => {
  try {
    const response = await axios.get(
      `${FIREBASE_URL}/emergency_alerts.json?auth=${FIREBASE_SECRET}`
    );

    if (response.data) {
      const dataArray = Object.entries(response.data)
        .map(([key, value]) => ({
          id: key,
          ...value
        }))
        .filter(alert => alert.status === 'active')
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      res.json({
        success: true,
        alerts: dataArray,
        count: dataArray.length
      });
    } else {
      res.json({
        success: true,
        alerts: [],
        count: 0
      });
    }
  } catch (error) {
    console.error('Error fetching active alerts:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch active alerts',
      message: error.message
    });
  }
});

// Resolve emergency alert
app.patch('/api/emergency-alerts/:alertId/resolve', async (req, res) => {
  try {
    const { alertId } = req.params;
    const { notes } = req.body;

    const updateData = {
      status: 'resolved',
      resolvedAt: new Date().toISOString(),
      resolvedNotes: notes || 'Resolved by user'
    };

    await axios.patch(
      `${FIREBASE_URL}/emergency_alerts/${alertId}.json?auth=${FIREBASE_SECRET}`,
      updateData
    );

    res.json({
      success: true,
      message: 'Alert resolved successfully',
      alertId: alertId
    });
  } catch (error) {
    console.error('Error resolving alert:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to resolve alert',
      message: error.message
    });
  }
});

// General sound analysis (legacy endpoint)
app.post('/api/analyze-sound', async (req, res) => {
  try {
    const { soundData } = req.body;

    if (!soundData || !Array.isArray(soundData) || soundData.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid sound data provided'
      });
    }

    // Calculate statistics
    const volumes = soundData.map(d => d.volume);
    const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const maxVolume = Math.max(...volumes);
    const minVolume = Math.min(...volumes);

    // Prepare data for OpenAI
    const prompt = `Analyze this sound level data from an IoT emergency detection system:

Data Points: ${soundData.length}
Average Volume: ${avgVolume.toFixed(2)}
Maximum Volume: ${maxVolume.toFixed(2)}
Minimum Volume: ${minVolume.toFixed(2)}
Time Range: ${soundData.length} seconds

Recent readings (last 10):
${soundData.slice(-10).map(d => `Volume: ${d.volume.toFixed(2)}, Timestamp: ${d.timestamp}ms`).join('\n')}

Please provide:
1. An assessment of the sound environment (quiet, moderate, noisy, dangerous)
2. Any patterns or anomalies detected
3. Safety assessment and recommendations
4. Any potential emergency indicators

Keep the analysis concise and focus on safety aspects.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are an expert in emergency sound detection and acoustic analysis. Analyze sound data with focus on safety and potential emergencies."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    const analysis = completion.choices[0].message.content;

    res.json({
      success: true,
      analysis,
      statistics: {
        dataPoints: soundData.length,
        avgVolume: avgVolume.toFixed(2),
        maxVolume: maxVolume.toFixed(2),
        minVolume: minVolume.toFixed(2)
      }
    });
  } catch (error) {
    console.error('Error analyzing sound data:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze sound data',
      message: error.message
    });
  }
});

// Get sound statistics
app.get('/api/sound-stats', async (req, res) => {
  try {
    const limit = req.query.limit || 100;
    const response = await axios.get(
      `${FIREBASE_URL}/sound_data.json?auth=${FIREBASE_SECRET}&orderBy="$key"&limitToLast=${limit}`
    );

    if (response.data) {
      const dataArray = Object.entries(response.data).map(([key, value]) => ({
        id: key,
        ...value
      }));

      const volumes = dataArray.map(d => d.volume);
      const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
      const maxVolume = Math.max(...volumes);
      const minVolume = Math.min(...volumes);

      res.json({
        success: true,
        statistics: {
          totalReadings: dataArray.length,
          avgVolume: avgVolume.toFixed(2),
          maxVolume: maxVolume.toFixed(2),
          minVolume: minVolume.toFixed(2),
          recentData: dataArray.slice(-10)
        }
      });
    } else {
      res.json({
        success: true,
        statistics: {
          totalReadings: 0,
          avgVolume: 0,
          maxVolume: 0,
          minVolume: 0,
          recentData: []
        }
      });
    }
  } catch (error) {
    console.error('Error fetching sound statistics:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

// Helper function to calculate volume from samples array
function calculateVolumeFromSamples(samples) {
  if (!samples || samples.length === 0) return 0;
  
  // Calculate RMS (Root Mean Square) for volume
  const sumOfSquares = samples.reduce((sum, sample) => sum + (sample * sample), 0);
  const rms = Math.sqrt(sumOfSquares / samples.length);
  
  return rms;
}

// Test endpoint - Direct Firebase fetch with raw samples
app.get('/api/test/firebase', async (req, res) => {
  try {
    // Fetch raw sample data (current structure in your Firebase)
    const rawDataResponse = await axios.get(
      `${FIREBASE_URL}.json?auth=${FIREBASE_SECRET}`
    );
    
    // Fetch emergency_alerts (if any)
    const alertsResponse = await axios.get(
      `${FIREBASE_URL}/emergency_alerts.json?auth=${FIREBASE_SECRET}`
    );

    // Process raw data
    let processedData = null;
    if (rawDataResponse.data) {
      const raw = rawDataResponse.data;
      
      // Calculate volume from samples if available
      let volume = 0;
      if (raw.samples && Array.isArray(raw.samples)) {
        volume = calculateVolumeFromSamples(raw.samples);
      }
      
      processedData = {
        sampleRate: raw.sample_rate || 0,
        samplesCount: raw.samples ? raw.samples.length : 0,
        rawSamples: raw.samples ? raw.samples.slice(0, 10) : [], // Show first 10 samples
        calculatedVolume: volume.toFixed(2),
        timestamp: raw.timestamp || 0
      };
    }

    // Format alerts
    const alerts = alertsResponse.data
      ? Object.entries(alertsResponse.data).map(([key, value]) => ({
          id: key,
          ...value
        }))
      : [];

    res.json({
      success: true,
      message: 'Firebase connection test successful',
      timestamp: new Date().toISOString(),
      data: {
        rawSoundData: processedData,
        emergencyAlerts: {
          count: alerts.length,
          records: alerts
        }
      },
      firebaseUrl: FIREBASE_URL,
      connectionStatus: 'Connected ✅',
      note: 'Volume calculated from samples array using RMS (Root Mean Square)'
    });
  } catch (error) {
    console.error('Firebase test failed:', error.message);
    res.status(500).json({
      success: false,
      error: 'Firebase connection failed',
      message: error.message,
      firebaseUrl: FIREBASE_URL,
      connectionStatus: 'Failed ❌'
    });
  }
});

// Real-time monitoring - Auto-detect emergencies from live data
app.get('/api/monitor/realtime', async (req, res) => {
  try {
    // Get current data from Firebase
    const response = await axios.get(`${FIREBASE_URL}.json?auth=${FIREBASE_SECRET}`);
    
    if (!response.data || !response.data.samples) {
      return res.json({
        success: true,
        monitoring: true,
        status: 'waiting',
        message: 'Waiting for data from ESP32...',
        timestamp: new Date().toISOString()
      });
    }

    // Calculate volume from samples
    const volume = calculateVolumeFromSamples(response.data.samples);
    
    const soundData = {
      volume: parseFloat(volume.toFixed(2)),
      timestamp: response.data.timestamp || Date.now(),
      sampleRate: response.data.sample_rate,
      samplesCount: response.data.samples.length
    };

    // Quick emergency classification based on volume (without AI for speed)
    let emergencyStatus = 'safe';
    let severity = 'none';
    let alertLevel = 'green';
    let recommendation = 'Environment is safe';

    if (volume >= 5000) {
      emergencyStatus = 'critical_emergency';
      severity = 'critical';
      alertLevel = 'red';
      recommendation = '🚨 CRITICAL! Possible gunshot or explosion detected. Immediate action required!';
    } else if (volume >= 3500) {
      emergencyStatus = 'high_emergency';
      severity = 'high';
      alertLevel = 'red';
      recommendation = '⚠️ HIGH ALERT! Loud unusual noise detected. Investigate immediately!';
    } else if (volume >= 2500) {
      emergencyStatus = 'moderate_emergency';
      severity = 'high';
      alertLevel = 'orange';
      recommendation = '⚠️ Warning! Possible scream or glass breaking. Check surroundings!';
    } else if (volume >= 1500) {
      emergencyStatus = 'low_alert';
      severity = 'low';
      alertLevel = 'yellow';
      recommendation = 'Elevated sound levels detected. Monitor situation.';
    } else {
      emergencyStatus = 'safe';
      severity = 'none';
      alertLevel = 'green';
      recommendation = '✅ All clear. Environment is safe.';
    }

    const isEmergency = volume >= 2500;

    // Auto-store critical emergencies in Firebase
    if (isEmergency && volume >= 3500) {
      try {
        const alertData = {
          timestamp: new Date().toISOString(),
          detectedAt: Date.now(),
          emergencyType: volume >= 5000 ? 'critical_sound' : 'loud_unusual_noise',
          severity: severity,
          confidence: 95,
          description: `Automatic detection: Volume level ${volume.toFixed(2)} detected`,
          recommendedAction: recommendation,
          soundData: {
            avgVolume: volume.toFixed(2),
            maxVolume: volume.toFixed(2),
            minVolume: volume.toFixed(2),
            dataPoints: soundData.samplesCount
          },
          status: 'active',
          autoDetected: true
        };
        
        await storeEmergencyAlert(alertData);
        console.log(`🚨 AUTO-ALERT STORED: ${emergencyStatus.toUpperCase()} - Volume: ${volume.toFixed(2)}`);
      } catch (error) {
        console.error('Failed to auto-store alert:', error.message);
      }
    }

    res.json({
      success: true,
      monitoring: true,
      status: emergencyStatus,
      emergency: {
        detected: isEmergency,
        severity: severity,
        alertLevel: alertLevel,
        recommendation: recommendation,
        volume: volume.toFixed(2)
      },
      soundData: soundData,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in realtime monitoring:', error.message);
    res.status(500).json({
      success: false,
      monitoring: false,
      error: 'Monitoring failed',
      message: error.message
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'AI-Powered Emergency Sound Detection System - Running',
    timestamp: new Date().toISOString(),
    features: {
      emergencyDetection: true,
      aiAnalysis: true,
      realTimeAlerts: true,
      realtimeMonitoring: true
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚨 AI-Powered Emergency Sound Detection System`);
  console.log(`🖥️  Server running on port ${PORT}`);
  console.log(`🔥 Firebase URL: ${FIREBASE_URL}`);
  console.log(`🤖 OpenAI Integration: ${process.env.OPENAI_API_KEY ? 'Active' : 'Not Configured'}`);
  console.log(`\n📡 Monitoring for:`);
  console.log(`   • Gunshots`);
  console.log(`   • Glass Breaking`);
  console.log(`   • Screams`);
  console.log(`   • Cries`);
  console.log(`   • Explosions`);
  console.log(`   • Loud/Unusual Noises`);
  console.log(`\n✅ System Ready\n`);
});
