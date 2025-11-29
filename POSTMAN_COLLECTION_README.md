# 🚨 Emergency Sound Detection API - Postman Collection

## Quick Import

Two methods to import the collection:

### Method 1: Create in Postman (Recommended)

Since JSON files can be tricky, here's how to manually create the collection:

1. Open Postman
2. Click **"New"** → **"Collection"**
3. Name it: `🚨 Emergency Sound Detection API`
4. Add folders and requests as shown below

## 📋 Collection Structure

### Folder 1: 🔴 Emergency Detection

**1. Detect Emergency Sound** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body (raw JSON):
{
  "soundData": [
    {"volume": 1250.5, "timestamp": 12345},
    {"volume": 1420.3, "timestamp": 13345}
  ]
}
```

**2. Detect Emergency - GUNSHOT (Critical)** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body:
{
  "soundData": [
    {"volume": 5500.0, "timestamp": 12345},
    {"volume": 5800.5, "timestamp": 12346},
    {"volume": 4200.3, "timestamp": 12347}
  ]
}
```

**3. Detect Emergency - EXPLOSION (Critical)** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body:
{
  "soundData": [
    {"volume": 6500.0, "timestamp": 10000},
    {"volume": 7200.5, "timestamp": 10001},
    {"volume": 6800.3, "timestamp": 10002}
  ]
}
```

**4. Detect Emergency - SCREAM (High)** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body:
{
  "soundData": [
    {"volume": 2800.5, "timestamp": 20000},
    {"volume": 3200.3, "timestamp": 20001},
    {"volume": 2950.8, "timestamp": 20002}
  ]
}
```

**5. Detect Emergency - GLASS BREAKING (High)** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body:
{
  "soundData": [
    {"volume": 3200.0, "timestamp": 30000},
    {"volume": 3650.5, "timestamp": 30001},
    {"volume": 2850.3, "timestamp": 30002}
  ]
}
```

**6. Detect Emergency - CRY (Low)** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body:
{
  "soundData": [
    {"volume": 1800.0, "timestamp": 40000},
    {"volume": 2100.5, "timestamp": 40001},
    {"volume": 1950.3, "timestamp": 40002}
  ]
}
```

**7. Detect Emergency - LOUD UNUSUAL (Medium)** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body:
{
  "soundData": [
    {"volume": 3800.0, "timestamp": 50000},
    {"volume": 4200.5, "timestamp": 50001},
    {"volume": 3950.3, "timestamp": 50002}
  ]
}
```

**8. Detect Emergency - NORMAL (Safe)** (POST)
```
URL: http://localhost:5000/api/detect-emergency
Body:
{
  "soundData": [
    {"volume": 850.0, "timestamp": 60000},
    {"volume": 920.5, "timestamp": 60001},
    {"volume": 880.3, "timestamp": 60002}
  ]
}
```

---

### Folder 2: 🚨 Emergency Alerts

**1. Get All Emergency Alerts** (GET)
```
URL: http://localhost:5000/api/emergency-alerts?limit=50&status=all
```

**2. Get Active Emergency Alerts** (GET)
```
URL: http://localhost:5000/api/emergency-alerts/active
```

**3. Resolve Emergency Alert** (PATCH)
```
URL: http://localhost:5000/api/emergency-alerts/:alertId/resolve
Body (raw JSON):
{
  "notes": "False alarm - investigated and confirmed safe"
}
```

---

### Folder 3: 📊 Sound Data

**1. Get Sound Data** (GET)
```
URL: http://localhost:5000/api/sound-data?limit=50
```

**2. Get Latest Sound Data** (GET)
```
URL: http://localhost:5000/api/sound-data/latest
```

**3. Get Sound Statistics** (GET)
```
URL: http://localhost:5000/api/sound-stats?limit=100
```

---

### Folder 4: 🤖 General Analysis

**1. Analyze Sound (General)** (POST)
```
URL: http://localhost:5000/api/analyze-sound
Body (raw JSON):
{
  "soundData": [
    {"volume": 1250.5, "timestamp": 12345},
    {"volume": 1420.3, "timestamp": 13345}
  ]
}
```

---

### Standalone Request: Health Check

**Health Check** (GET)
```
URL: http://localhost:5000/api/health
```

---

## 🎯 Testing Workflow

### Quick Test Sequence:
1. **Health Check** → Verify server running
2. **Detect Emergency - NORMAL** → Test with safe sounds
3. **Detect Emergency - SCREAM** → Test emergency detection
4. **Get Active Emergency Alerts** → View triggered alerts
5. **Resolve Emergency Alert** → Mark alerts as resolved

### Test Different Emergencies:
- **CRITICAL**: Gunshot, Explosion (volume 4000-7000+)
- **HIGH**: Scream, Glass Breaking (volume 2000-4000)
- **MEDIUM**: Loud Unusual Noise (volume 3000-5000)
- **LOW**: Cry (volume 1500-2500)
- **NONE**: Normal sounds (volume < 2000)

---

## 📈 Expected Responses

### Emergency Detection Response:
```json
{
  "success": true,
  "detection": {
    "emergencyType": "scream",
    "isEmergency": true,
    "confidence": "85",
    "description": "Detected a human scream indicating distress",
    "recommendedAction": "Immediate investigation required",
    "reasoning": "High volume spike consistent with scream pattern",
    "severity": "high",
    "timestamp": "2025-11-29T10:30:00.000Z",
    "alertId": "-abc123xyz"
  },
  "statistics": {
    "dataPoints": 3,
    "avgVolume": "2983.20",
    "maxVolume": "3200.30",
    "minVolume": "2800.50"
  }
}
```

### Emergency Alerts Response:
```json
{
  "success": true,
  "alerts": [
    {
      "id": "-abc123",
      "timestamp": "2025-11-29T10:30:00.000Z",
      "emergencyType": "scream",
      "severity": "high",
      "confidence": "85",
      "description": "Detected a human scream",
      "recommendedAction": "Immediate investigation required",
      "status": "active",
      "soundData": {
        "avgVolume": "2983.20",
        "maxVolume": "3200.30",
        "minVolume": "2800.50"
      }
    }
  ],
  "count": 1
}
```

---

## 🚨 Emergency Types & Volume Ranges

| Emergency Type | Volume Range | Severity | Example |
|----------------|--------------|----------|---------|
| Gunshot | 4000-6000+ | CRITICAL | 5500 |
| Explosion | 5000+ | CRITICAL | 6500 |
| Scream | 2000-3500 | HIGH | 2800-3200 |
| Glass Breaking | 2500-4000 | HIGH | 3200-3650 |
| Loud Unusual | 3000-5000 | MEDIUM | 3800-4200 |
| Cry | 1500-2500 | LOW | 1800-2100 |
| Normal | < 2000 | NONE | 850-920 |

---

## 💡 Pro Tips

1. **Test in Order**: Start with NORMAL, then escalate to CRITICAL
2. **Check Alerts**: After each emergency detection, check active alerts
3. **Resolve Alerts**: Mark false alarms as resolved with notes
4. **Monitor Firebase**: Check Firebase Console to see stored alerts
5. **Real Data**: Replace test volumes with real sensor data

---

## 🔧 Troubleshooting

**No emergency detected when expected:**
- Check volume ranges match emergency types
- Ensure OpenAI API key is configured
- Review AI response in server logs

**Alert not stored:**
- Check Firebase connection
- Verify Firebase write permissions
- Check server console for errors

**Low AI confidence:**
- Provide more data points (5-10 recommended)
- Ensure volume ranges are distinct
- Check for sufficient volume variation

---

Happy Testing! 🎉

For issues, check server logs and Firebase Console.

