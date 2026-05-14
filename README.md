# YouTube Playlist Transcript Web Application

A web application that generates and downloads transcripts from all videos in a YouTube playlist. The application provides a user-friendly interface with real-time progress updates and automatic file download.

## Features

- Web-based interface for easy playlist URL input
- Real-time progress updates during transcript generation
- Support for Indonesian and English subtitles
- Automatic rate limiting to avoid YouTube blocking
- Responsive design for desktop and mobile devices
- One-click download of generated transcript files

## Prerequisites

- Node.js (version 14 or higher recommended)
- npm (comes with Node.js)

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (optional):
```bash
cp .env.example .env
```

Edit the `.env` file to customize configuration if needed.

## Configuration

The application can be configured using environment variables. Create a `.env` file in the root directory with the following options:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port number | `3000` |
| `TEMP_DIR` | Directory for temporary transcript files | `./temp` |
| `RATE_LIMIT_MAX` | Maximum requests per window | `10` |

Example `.env` file:
```
PORT=3000
TEMP_DIR=./temp
RATE_LIMIT_MAX=10
```

## Usage

### Starting the Server

**Production mode:**
```bash
npm start
```

**Development mode (with auto-restart):**
```bash
npm dev
```

The server will start and display:
```
Server running on port 3000
Access the application at http://localhost:3000
```

### Using the Web Interface

1. Open your browser and navigate to `http://localhost:3000`

2. Enter a YouTube playlist URL in the input field
   - Example: `https://www.youtube.com/playlist?list=PLxxxxxxxxxxxxxxxx`

3. Click the "Generate Transcripts" button

4. Monitor the real-time progress as videos are processed

5. Once complete, click the "Download" button to save the transcript file

### Generated File Format

The transcript file will be named `transkrip_final_[timestamp].txt` and contains:
- Playlist title at the top
- Each video title as a section header
- Full transcript text for each video
- UTF-8 encoding for international character support

## API Endpoints

### POST /api/generate

Start transcript generation for a YouTube playlist.

**Request Body:**
```json
{
  "playlistUrl": "https://www.youtube.com/playlist?list=PLxxxxxxxxxxxxxxxx"
}
```

**Success Response (200):**
```json
{
  "type": "success",
  "sessionId": "uuid-v4-session-id"
}
```

**Error Response (400):**
```json
{
  "type": "error",
  "code": "INVALID_URL",
  "message": "Invalid YouTube playlist URL"
}
```

### GET /api/progress/:sessionId

Server-Sent Events (SSE) endpoint for real-time progress updates.

**Progress Event:**
```json
{
  "type": "progress",
  "current": 1,
  "total": 10,
  "videoTitle": "Video Title"
}
```

**Complete Event:**
```json
{
  "type": "complete",
  "filename": "transkrip_final_1234567890.txt",
  "downloadUrl": "/api/download/transkrip_final_1234567890.txt"
}
```

**Error Event:**
```json
{
  "type": "error",
  "message": "Error description"
}
```

### GET /api/download/:filename

Download a generated transcript file.

**Response:**
- Content-Type: `text/plain; charset=utf-8`
- Content-Disposition: `attachment; filename="[filename]"`
- File is automatically deleted after successful download

**Error Response (404):**
```json
{
  "type": "error",
  "code": "FILE_NOT_FOUND",
  "message": "Transcript file not found"
}
```

## Testing

Run the test suite:
```bash
npm test
```

## Project Structure

```
.
├── public/              # Static files (HTML, CSS, JS)
│   ├── index.html      # Main web interface
│   ├── styles.css      # Application styles
│   └── app.js          # Client-side JavaScript
├── services/           # Business logic services
│   ├── transcriptService.js  # Transcript generation
│   └── sseManager.js         # Server-Sent Events manager
├── utils/              # Utility functions
│   ├── validation.js   # URL validation
│   └── formatting.js   # Text formatting
├── tests/              # Test files
├── temp/               # Temporary transcript files
├── server.js           # Express server
├── package.json        # Dependencies and scripts
└── .env.example        # Environment variable template
```

## How It Works

1. **User Input**: User enters a YouTube playlist URL in the web interface
2. **Validation**: Server validates the URL format
3. **Session Creation**: Server generates a unique session ID and returns it to the client
4. **SSE Connection**: Client establishes Server-Sent Events connection for progress updates
5. **Transcript Generation**: Server fetches playlist metadata and processes each video:
   - Attempts to fetch Indonesian subtitles first
   - Falls back to English subtitles if Indonesian not available
   - Waits 2 seconds between requests (rate limiting)
   - Sends progress updates via SSE
6. **File Creation**: Server concatenates all transcripts and saves to temp directory
7. **Download**: Client receives completion event and enables download button
8. **Cleanup**: File is automatically deleted after successful download

## Rate Limiting

The application implements rate limiting to avoid being blocked by YouTube:
- 2-second delay between consecutive subtitle fetch requests
- Configurable maximum requests per window via `RATE_LIMIT_MAX` environment variable

## Error Handling

The application handles various error scenarios:
- Invalid or malformed playlist URLs
- Private or unavailable playlists
- Network connectivity issues
- Videos without available subtitles
- Server errors

Errors are displayed to users with clear, actionable messages.

## Browser Compatibility

The application works on modern browsers that support:
- ES6 JavaScript
- Server-Sent Events (EventSource API)
- Fetch API

Tested on:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Troubleshooting

**Server won't start:**
- Check if port 3000 is already in use
- Try changing the PORT in `.env` file

**Transcripts not generating:**
- Verify the playlist URL is correct and public
- Check your internet connection
- Some videos may not have subtitles available

**Download not working:**
- Check browser console for errors
- Ensure popup blockers are not interfering
- Verify the temp directory exists and is writable

## License

ISC

## Contributing

Contributions are welcome! Please ensure all tests pass before submitting pull requests.
