# 🧪 Firebase Testing Guide

Quick guide to test your Firebase Realtime Database connection.

---

## 🚀 Test Endpoint

### New Test Method Added:
```
GET /api/test/firebase
```

This endpoint directly fetches data from Firebase to verify your connection.

---

## 📋 CURL Commands

### 1. Basic Test (Default 10 records)
```bash
curl http://localhost:5000/api/test/firebase
```

### 2. Test with More Records (50 records)
```bash
curl "http://localhost:5000/api/test/firebase?limit=50"
```

### 3. Pretty Print JSON Output
```bash
curl http://localhost:5000/api/test/firebase | json_pp
```

Or with jq (if installed):
```bash
curl http://localhost:5000/api/test/firebase | jq
```

### 4. Save Output to File
```bash
curl http://localhost:5000/api/test/firebase > firebase-test-result.json
```

### 5. Show Only Headers (Check Status)
```bash
curl -I http://localhost:5000/api/test/firebase
```

### 6. Verbose Output (Debug Connection)
```bash
curl -v http://localhost:5000/api/test/firebase
```

---

## 📊 Expected Response

### Success Response:
```json
{
  "success": true,
  "message": "Firebase connection test successful",
  "timestamp": "2025-11-29T12:00:00.000Z",
  "data": {
    "soundData": {
      "count": 10,
      "records": [
        {
          "id": "-abc123",
          "volume": 1234.56,
          "timestamp": 12345
        }
      ]
    },
    "emergencyAlerts": {
      "count": 2,
      "records": [
        {
          "id": "-xyz789",
          "emergencyType": "scream",
          "severity": "high",
          "timestamp": "2025-11-29T11:30:00.000Z",
          "status": "active"
        }
      ]
    }
  },
  "firebaseUrl": "https://wether-iot-default-rtdb.firebaseio.com/",
  "connectionStatus": "Connected ✅"
}
```

### Error Response:
```json
{
  "success": false,
  "error": "Firebase connection failed",
  "message": "Request failed with status code 401",
  "firebaseUrl": "https://wether-iot-default-rtdb.firebaseio.com/",
  "connectionStatus": "Failed ❌"
}
```

---

## 🧪 Testing Scenarios

### Test 1: Verify Backend is Running
```bash
curl http://localhost:5000/api/health
```

**Expected**: `200 OK` with system status

---

### Test 2: Check Firebase Connection
```bash
curl http://localhost:5000/api/test/firebase
```

**Expected**: `200 OK` with sound_data and emergency_alerts

---

### Test 3: Verify ESP32 is Sending Data
```bash
curl "http://localhost:5000/api/test/firebase?limit=5" | jq '.data.soundData.records[-1]'
```

**Expected**: Most recent sound reading with current timestamp

---

### Test 4: Check Emergency Alerts
```bash
curl http://localhost:5000/api/test/firebase | jq '.data.emergencyAlerts'
```

**Expected**: List of emergency alerts (if any)

---

## 🔍 What This Endpoint Tests

✅ **Firebase Authentication** - Verifies your secret key works  
✅ **Database Access** - Confirms read permissions  
✅ **Sound Data** - Shows if ESP32 is sending data  
✅ **Emergency Alerts** - Shows if detection is working  
✅ **Connection Status** - Real-time connection check  

---

## 🛠️ Troubleshooting

### Issue: Connection Refused
```bash
curl: (7) Failed to connect to localhost port 5000
```

**Solution**: Start the backend server
```bash
cd backend
npm start
```

---

### Issue: 401 Unauthorized
```json
{
  "error": "Firebase connection failed",
  "message": "Request failed with status code 401"
}
```

**Solution**: Check Firebase secret in `.env` file
```bash
cat backend/.env | grep FIREBASE_SECRET
```

---

### Issue: Empty Data
```json
{
  "soundData": { "count": 0, "records": [] }
}
```

**Solution**: 
1. Check if ESP32 is connected and running
2. Verify ESP32 Serial Monitor shows data being sent
3. Check Firebase Console at: https://console.firebase.google.com/

---

### Issue: No Emergency Alerts
```json
{
  "emergencyAlerts": { "count": 0, "records": [] }
}
```

**Solution**: This is normal if no emergencies have been detected yet. Test by running:
```bash
curl -X POST http://localhost:5000/api/detect-emergency \
  -H "Content-Type: application/json" \
  -d '{
    "soundData": [
      {"volume": 3000, "timestamp": 12345},
      {"volume": 3200, "timestamp": 12346}
    ]
  }'
```

---

## 🎯 Quick Test Script

Create a test script to run all tests:

```bash
#!/bin/bash
echo "🧪 Testing Firebase Connection..."
echo ""

echo "1️⃣ Testing Health Check..."
curl -s http://localhost:5000/api/health | jq '.message'
echo ""

echo "2️⃣ Testing Firebase Connection..."
curl -s http://localhost:5000/api/test/firebase | jq '.connectionStatus'
echo ""

echo "3️⃣ Sound Data Count..."
curl -s http://localhost:5000/api/test/firebase | jq '.data.soundData.count'
echo ""

echo "4️⃣ Emergency Alerts Count..."
curl -s http://localhost:5000/api/test/firebase | jq '.data.emergencyAlerts.count'
echo ""

echo "✅ Tests Complete!"
```

Save as `test-firebase.sh` and run:
```bash
chmod +x test-firebase.sh
./test-firebase.sh
```

---

## 📱 Test from Browser

You can also test directly in your browser:

```
http://localhost:5000/api/test/firebase
```

This will show formatted JSON in the browser.

---

## 🔗 Related Endpoints

After testing Firebase connection, test these:

```bash
# Get latest sound data
curl http://localhost:5000/api/sound-data/latest

# Get sound statistics
curl http://localhost:5000/api/sound-stats

# Get active emergency alerts
curl http://localhost:5000/api/emergency-alerts/active
```

---

## 💡 Pro Tips

1. **Use jq for better formatting:**
   ```bash
   curl http://localhost:5000/api/test/firebase | jq '.'
   ```

2. **Check only connection status:**
   ```bash
   curl -s http://localhost:5000/api/test/firebase | jq -r '.connectionStatus'
   ```

3. **Count total records:**
   ```bash
   curl -s http://localhost:5000/api/test/firebase | jq '.data | .soundData.count + .emergencyAlerts.count'
   ```

4. **Get latest volume:**
   ```bash
   curl -s http://localhost:5000/api/test/firebase | jq '.data.soundData.records[-1].volume'
   ```

---

## ✅ Success Indicators

Your Firebase connection is working if you see:

✅ `"connectionStatus": "Connected ✅"`  
✅ `"success": true`  
✅ Sound data count > 0  
✅ Recent timestamps in data  

---

## 🚨 Need Help?

1. Check backend logs: `npm start` output
2. Check Firebase Console: https://console.firebase.google.com/
3. Verify ESP32 Serial Monitor shows data being sent
4. Check `.env` file has correct credentials

---

**Happy Testing!** 🎉

For more information, see:
- `backend/README.md` - Backend documentation
- `EMERGENCY_DETECTION_GUIDE.md` - Complete system guide

