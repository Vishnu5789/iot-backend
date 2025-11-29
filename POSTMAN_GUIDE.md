# Postman API Testing Guide

Complete guide for testing the Sound Monitor API using Postman.

## 📥 Import the Collection

### Method 1: Import JSON File
1. Open Postman
2. Click **Import** button (top left)
3. Select **File** tab
4. Choose `Sound_Monitor_API.postman_collection.json`
5. Click **Import**

### Method 2: Drag and Drop
- Simply drag the `Sound_Monitor_API.postman_collection.json` file into Postman

## 📋 Available Endpoints

The collection includes 10 pre-configured requests:

### 1. Health Check
- **Method**: GET
- **URL**: `http://localhost:5000/api/health`
- **Description**: Verify server is running
- **Expected Response**:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2025-11-29T10:30:00.000Z"
}
```

---

### 2. Get Sound Data
- **Method**: GET
- **URL**: `http://localhost:5000/api/sound-data?limit=50`
- **Query Parameters**:
  - `limit` (optional): Number of records (default: 50)
- **Expected Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "-abc123",
      "volume": 1250.5,
      "timestamp": 12345
    }
  ],
  "count": 50
}
```

---

### 3. Get Sound Data (100 records)
- **Method**: GET
- **URL**: `http://localhost:5000/api/sound-data?limit=100`
- **Description**: Fetch last 100 records

---

### 4. Get Sound Data (All - No Limit)
- **Method**: GET
- **URL**: `http://localhost:5000/api/sound-data?limit=1000`
- **Description**: Fetch up to 1000 records

---

### 5. Get Latest Sound Data
- **Method**: GET
- **URL**: `http://localhost:5000/api/sound-data/latest`
- **Description**: Get most recent reading
- **Expected Response**:
```json
{
  "success": true,
  "data": {
    "id": "-xyz789",
    "volume": 1450.2,
    "timestamp": 98765
  }
}
```

---

### 6. Get Sound Statistics
- **Method**: GET
- **URL**: `http://localhost:5000/api/sound-stats?limit=100`
- **Query Parameters**:
  - `limit` (optional): Records to analyze (default: 100)
- **Expected Response**:
```json
{
  "success": true,
  "statistics": {
    "totalReadings": 100,
    "avgVolume": "1250.50",
    "maxVolume": "3500.00",
    "minVolume": "450.00",
    "recentData": [...]
  }
}
```

---

### 7. Get Sound Statistics (Last 50)
- **Method**: GET
- **URL**: `http://localhost:5000/api/sound-stats?limit=50`
- **Description**: Statistics for last 50 readings

---

### 8. Analyze Sound with AI
- **Method**: POST
- **URL**: `http://localhost:5000/api/analyze-sound`
- **Headers**: `Content-Type: application/json`
- **Body**:
```json
{
  "soundData": [
    {
      "volume": 850.5,
      "timestamp": 12345
    },
    {
      "volume": 920.3,
      "timestamp": 13345
    }
  ]
}
```
- **Expected Response**:
```json
{
  "success": true,
  "analysis": "Based on the sound data analysis...",
  "statistics": {
    "dataPoints": 5,
    "avgVolume": "875.28",
    "maxVolume": "920.30",
    "minVolume": "780.20"
  }
}
```
- **⚠️ Note**: Requires OpenAI API key in `.env`

---

### 9. Analyze Sound - Noisy Environment
- **Method**: POST
- **URL**: `http://localhost:5000/api/analyze-sound`
- **Description**: Test with high volume data (3500-4500 range)

---

### 10. Analyze Sound - Quiet Environment
- **Method**: POST
- **URL**: `http://localhost:5000/api/analyze-sound`
- **Description**: Test with low volume data (250-320 range)

---

## 🚀 Quick Start Testing

### Step 1: Start Backend Server
```bash
cd backend
npm start
```

Server should be running on `http://localhost:5000`

### Step 2: Test Health Check
1. Open Postman
2. Select **Health Check** request
3. Click **Send**
4. Verify you get a 200 OK response

### Step 3: Test Data Retrieval
1. Make sure your ESP32 has sent some data to Firebase
2. Select **Get Sound Data** request
3. Click **Send**
4. You should see an array of sound readings

### Step 4: Test AI Analysis
1. Ensure OpenAI API key is set in `backend/.env`
2. Select **Analyze Sound with AI** request
3. Click **Send**
4. Wait 3-5 seconds for AI response

## 🔧 Collection Variables

The collection includes these variables for easy customization:

- `baseUrl`: `http://localhost:5000` (change if using different port)
- `apiPath`: `/api` (API path prefix)

### To Change Variables:
1. Click collection name (Sound Monitor API)
2. Go to **Variables** tab
3. Edit `Current value`
4. Save changes

## 🧪 Testing Scenarios

### Scenario 1: First Time Setup
1. Health Check → Verify server is running
2. Get Latest Sound Data → Check if ESP32 is sending data
3. Get Sound Data → View historical data

### Scenario 2: Data Analysis
1. Get Sound Statistics → View overall metrics
2. Get Sound Data (100 records) → Fetch data
3. Analyze Sound with AI → Get intelligent insights

### Scenario 3: Real-time Monitoring
1. Get Latest Sound Data → Check current reading
2. Repeat every few seconds to monitor changes

### Scenario 4: Testing Different Environments
1. Use "Analyze Sound - Quiet Environment" for baseline
2. Use "Analyze Sound - Noisy Environment" for alerts
3. Compare AI insights

## 📊 Response Codes

- **200 OK**: Successful request
- **400 Bad Request**: Invalid data (e.g., empty soundData array)
- **500 Internal Server Error**: Server error (check Firebase/OpenAI config)

## ⚠️ Common Issues

### Issue: Connection Refused
**Solution**: Make sure backend server is running on port 5000

### Issue: Empty Data Array
**Solution**: 
- Verify ESP32 is connected and sending data
- Check Firebase Console for `sound_data` node
- Verify Firebase URL and secret in `.env`

### Issue: AI Analysis Failed
**Solution**:
- Check OpenAI API key in `backend/.env`
- Verify OpenAI account has available credits
- Check console logs for detailed error

### Issue: Invalid soundData Error
**Solution**: Ensure POST body includes `soundData` array with at least one object containing `volume` and `timestamp`

## 💡 Pro Tips

1. **Save Responses**: Click **Save Response** to create example responses
2. **Use Tests Tab**: Add automatic validation scripts
3. **Environment Variables**: Create different environments (dev, prod)
4. **Pre-request Scripts**: Fetch fresh data before AI analysis
5. **Collection Runner**: Run all requests in sequence for full testing

## 🔄 Workflow Example

### Complete Test Flow:
```
1. Health Check (verify server)
   ↓
2. Get Latest Sound Data (check connectivity)
   ↓
3. Get Sound Data (limit=50) (fetch dataset)
   ↓
4. Get Sound Statistics (view metrics)
   ↓
5. Analyze Sound with AI (get insights)
```

## 📝 Custom Request Template

To test with your own data:

```json
{
  "soundData": [
    {
      "volume": YOUR_VOLUME_VALUE,
      "timestamp": YOUR_TIMESTAMP
    }
  ]
}
```

## 🛠️ Advanced: Automated Testing

### Using Newman (Postman CLI)

Install Newman:
```bash
npm install -g newman
```

Run collection:
```bash
newman run Sound_Monitor_API.postman_collection.json
```

## 📚 Additional Resources

- [Postman Documentation](https://learning.postman.com/)
- [Backend API README](./README.md)
- [Main Project README](../README.md)

---

Happy Testing! 🎉

For issues or questions, check the backend logs and Firebase Console.

