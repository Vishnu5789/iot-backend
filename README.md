# Sound Monitor Backend

Express.js backend server for the Sound Monitor IoT system.

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Configure `.env` file with your credentials:
```env
FIREBASE_DATABASE_URL=https://wether-iot-default-rtdb.firebaseio.com/
FIREBASE_SECRET=dfY9XQkq6WoUM6ozavUlO3Zts96GMrhgK1dgQCHy
OPENAI_API_KEY=your_openai_api_key_here
PORT=5000
```

3. Start the server:
```bash
npm start
```

## Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with auto-reload (requires nodemon)

## 📮 Postman Collection

A complete Postman collection is available for testing all API endpoints:
- **File**: `Sound_Monitor_API.postman_collection.json`
- **Guide**: See `POSTMAN_GUIDE.md` for detailed testing instructions

Import the collection into Postman to test all endpoints with pre-configured requests.

## API Documentation

### Health Check
```
GET /api/health
```
Returns server status and timestamp.

### Get Sound Data
```
GET /api/sound-data?limit=50
```
Query Parameters:
- `limit` (optional): Number of records to fetch (default: 50)

### Get Latest Reading
```
GET /api/sound-data/latest
```
Returns the most recent sound reading.

### Get Statistics
```
GET /api/sound-stats?limit=100
```
Query Parameters:
- `limit` (optional): Number of records for statistics (default: 100)

### Analyze Sound with AI
```
POST /api/analyze-sound
Content-Type: application/json

{
  "soundData": [
    { "volume": 1500, "timestamp": 12345 },
    { "volume": 2000, "timestamp": 12346 }
  ]
}
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| FIREBASE_DATABASE_URL | Firebase Realtime Database URL | Yes |
| FIREBASE_SECRET | Firebase database secret | Yes |
| OPENAI_API_KEY | OpenAI API key for analysis | Yes |
| PORT | Server port number | No (default: 5000) |

## Dependencies

- `express` - Web framework
- `cors` - Enable CORS
- `dotenv` - Environment variable management
- `axios` - HTTP client for Firebase
- `openai` - OpenAI API client

## Development

Install nodemon for development:
```bash
npm install --save-dev nodemon
```

Then use:
```bash
npm run dev
```

