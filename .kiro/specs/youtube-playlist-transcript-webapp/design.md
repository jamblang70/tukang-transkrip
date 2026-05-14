# Design Document: YouTube Playlist Transcript Web Application

## Overview

This design document describes the architecture for converting the existing Node.js command-line transcript generator into a web application. The system will provide a browser-based interface for users to input YouTube playlist URLs and download concatenated transcripts from all videos in the playlist.

### Key Design Goals

1. **Minimal Migration Effort**: Reuse existing dependencies (ytpl, youtube-caption-extractor) and core logic
2. **Real-time Feedback**: Provide progress updates during long-running transcript generation
3. **Simple Deployment**: Single-server architecture suitable for personal or small-scale use
4. **Responsive Design**: Support both desktop and mobile browsers

### Technology Choices

- **Backend Framework**: Express.js (lightweight, well-suited for Node.js web apps)
- **Frontend**: Vanilla JavaScript with Server-Sent Events (SSE) for real-time updates
- **Existing Libraries**: ytpl (v2.3.0+), youtube-caption-extractor (v1.10.1+)

## Architecture

### System Architecture

The application follows a client-server architecture with three main components:

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser Client                        │
│  ┌────────────────┐  ┌──────────────┐  ┌─────────────────┐ │
│  │  HTML Form     │  │  Progress    │  │  Download       │ │
│  │  (URL Input)   │  │  Display     │  │  Handler        │ │
│  └────────────────┘  └──────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/SSE
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Express.js Server                       │
│  ┌────────────────┐  ┌──────────────┐  ┌─────────────────┐ │
│  │  Static File   │  │  API Routes  │  │  SSE Stream     │ │
│  │  Server        │  │  Handler     │  │  Manager        │ │
│  └────────────────┘  └──────────────┘  └─────────────────┘ │
│                              │                               │
│                              ▼                               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         Transcript Generator Service                  │  │
│  │  - Playlist fetching (ytpl)                          │  │
│  │  - Subtitle extraction (youtube-caption-extractor)   │  │
│  │  - Rate limiting (2-second delays)                   │  │
│  │  - Progress event emission                           │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ API Calls
                              ▼
                    ┌──────────────────┐
                    │  YouTube API     │
                    │  (via libraries) │
                    └──────────────────┘
```

### Request Flow

1. **Initial Page Load**: Server serves static HTML/CSS/JS files
2. **Transcript Generation Request**:
   - User submits playlist URL via form
   - Client establishes SSE connection to `/api/progress/:sessionId`
   - Client sends POST request to `/api/generate` with playlist URL
   - Server validates URL and starts transcript generation
   - Server emits progress events via SSE as videos are processed
   - Client updates UI with real-time progress
3. **Download**:
   - Upon completion, server stores transcript file temporarily
   - Client receives completion event with download URL
   - User clicks download button
   - Server sends file and cleans up temporary storage

## Components and Interfaces

### 1. Frontend Components

#### 1.1 HTML Structure

```html
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>YouTube Playlist Transcript Generator</title>
    <link rel="stylesheet" href="/styles.css">
</head>
<body>
    <div class="container">
        <h1>YouTube Playlist Transcript Generator</h1>
        <form id="playlistForm">
            <input type="text" id="playlistUrl" placeholder="Enter YouTube playlist URL">
            <button type="submit">Generate Transcripts</button>
        </form>
        <div id="status" class="hidden"></div>
        <div id="progress" class="hidden"></div>
        <button id="downloadBtn" class="hidden">Download Transcript</button>
    </div>
    <script src="/app.js"></script>
</body>
</html>
```

#### 1.2 Client-Side JavaScript (app.js)

**Key Functions**:

- `handleFormSubmit(event)`: Validates input, initiates SSE connection, sends generation request
- `connectSSE(sessionId)`: Establishes Server-Sent Events connection for progress updates
- `handleProgressEvent(event)`: Updates UI based on progress events
- `handleDownload()`: Triggers file download

**Event Types from Server**:
- `start`: Generation started (payload: `{playlistTitle, totalVideos}`)
- `progress`: Video processing update (payload: `{current, total, videoTitle, status}`)
- `complete`: Generation finished (payload: `{downloadUrl, filename}`)
- `error`: Error occurred (payload: `{message}`)

#### 1.3 CSS (styles.css)

**Responsive Design**:
- Desktop (>768px): Centered container, max-width 600px
- Mobile (≤768px): Full-width with padding, larger touch targets

### 2. Backend Components

#### 2.1 Express Server (server.js)

**Responsibilities**:
- Serve static files (HTML, CSS, JS)
- Handle API routes
- Manage SSE connections
- Coordinate transcript generation

**Key Routes**:

```javascript
// Static files
app.use(express.static('public'));

// API endpoints
POST   /api/generate        // Start transcript generation
GET    /api/progress/:sessionId  // SSE endpoint for progress updates
GET    /api/download/:filename   // Download generated transcript
```

#### 2.2 Transcript Generator Service (transcriptService.js)

**Interface**:

```javascript
class TranscriptService {
    /**
     * Generate transcripts from a YouTube playlist
     * @param {string} playlistUrl - YouTube playlist URL
     * @param {Function} progressCallback - Called with progress events
     * @returns {Promise<{filename: string, content: string}>}
     */
    async generateTranscripts(playlistUrl, progressCallback)
}
```

**Progress Callback Events**:

```javascript
// Event types
progressCallback({
    type: 'start',
    playlistTitle: string,
    totalVideos: number
});

progressCallback({
    type: 'progress',
    current: number,
    total: number,
    videoTitle: string,
    status: 'success' | 'failed'
});

progressCallback({
    type: 'complete',
    filename: string
});

progressCallback({
    type: 'error',
    message: string
});
```

**Core Logic** (adapted from existing gabung-transkrip.js):

```javascript
async generateTranscripts(playlistUrl, progressCallback) {
    // 1. Fetch playlist metadata using ytpl
    const playlist = await ytpl(playlistUrl);
    
    // 2. Emit start event
    progressCallback({
        type: 'start',
        playlistTitle: playlist.title,
        totalVideos: playlist.items.length
    });
    
    // 3. Initialize transcript content
    let content = `PLAYLIST: ${playlist.title}\n\n`;
    
    // 4. Process each video
    for (const [index, item] of playlist.items.entries()) {
        try {
            // Try Indonesian subtitles first
            const subtitles = await getSubtitles({
                videoID: item.id,
                lang: 'id'
            });
            const text = subtitles.map(s => s.text).join(' ');
            content += `=== VIDEO: ${item.title} ===\n${text}\n\n`;
            
            progressCallback({
                type: 'progress',
                current: index + 1,
                total: playlist.items.length,
                videoTitle: item.title,
                status: 'success'
            });
        } catch (err) {
            // Fallback to English
            try {
                const subEn = await getSubtitles({
                    videoID: item.id,
                    lang: 'en'
                });
                const textEn = subEn.map(s => s.text).join(' ');
                content += `=== VIDEO: ${item.title} ===\n${textEn}\n\n`;
                
                progressCallback({
                    type: 'progress',
                    current: index + 1,
                    total: playlist.items.length,
                    videoTitle: item.title,
                    status: 'success'
                });
            } catch (errEn) {
                // Both languages failed
                progressCallback({
                    type: 'progress',
                    current: index + 1,
                    total: playlist.items.length,
                    videoTitle: item.title,
                    status: 'failed'
                });
            }
        }
        
        // 5. Rate limiting: 2-second delay
        await sleep(2000);
    }
    
    // 6. Generate filename and return
    const filename = `transkrip_final_${Date.now()}.txt`;
    return { filename, content };
}
```

#### 2.3 SSE Manager (sseManager.js)

**Responsibilities**:
- Maintain active SSE connections
- Route progress events to correct clients
- Clean up closed connections

**Interface**:

```javascript
class SSEManager {
    /**
     * Register a new SSE connection
     * @param {string} sessionId - Unique session identifier
     * @param {Response} res - Express response object
     */
    addConnection(sessionId, res)
    
    /**
     * Send event to a specific session
     * @param {string} sessionId
     * @param {object} data - Event data
     */
    sendEvent(sessionId, data)
    
    /**
     * Remove connection when closed
     * @param {string} sessionId
     */
    removeConnection(sessionId)
}
```

## Data Models

### Session Data

```javascript
{
    sessionId: string,        // UUID v4
    playlistUrl: string,      // YouTube playlist URL
    status: 'pending' | 'processing' | 'complete' | 'error',
    filename: string | null,  // Generated filename
    createdAt: Date,
    completedAt: Date | null
}
```

### Transcript File Format

```
PLAYLIST: [Playlist Title]

=== VIDEO: [Video 1 Title] ===
[Video 1 transcript text...]

=== VIDEO: [Video 2 Title] ===
[Video 2 transcript text...]

...
```

### Progress Event Schema

```javascript
{
    type: 'start' | 'progress' | 'complete' | 'error',
    // For 'start'
    playlistTitle?: string,
    totalVideos?: number,
    // For 'progress'
    current?: number,
    total?: number,
    videoTitle?: string,
    status?: 'success' | 'failed',
    // For 'complete'
    downloadUrl?: string,
    filename?: string,
    // For 'error'
    message?: string
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Empty Input Validation

*For any* input string that is empty or contains only whitespace characters, the URL validation function SHALL reject the input and return a validation error.

**Validates: Requirements 1.3**

### Property 2: Invalid URL Format Detection

*For any* string that does not match the YouTube playlist URL format (missing required components like domain, playlist parameter), the URL validation function SHALL identify it as invalid and return an appropriate error.

**Validates: Requirements 6.1**

### Property 3: Processing Continuation After Failures

*For any* list of videos where some subset fails subtitle extraction, the transcript generator SHALL attempt to process all remaining videos in the list, ensuring that individual failures do not halt the entire process.

**Validates: Requirements 2.4**

### Property 4: Transcript Formatting Consistency

*For any* playlist with title T and list of videos V with their transcripts, the formatted output SHALL:
- Begin with "PLAYLIST: T"
- Contain each video title as a section header in the format "=== VIDEO: [title] ==="
- Follow each header immediately with its corresponding transcript text
- Maintain this structure for all videos in order

**Validates: Requirements 2.5, 2.6, 2.7, 5.5**

### Property 5: Rate Limiting Independence

*For any* sequence of video processing operations with mixed success and failure outcomes, the rate limiting delay (2 seconds) SHALL be applied between each consecutive operation regardless of whether the previous operation succeeded or failed.

**Validates: Requirements 3.3**

### Property 6: Progress Event Data Completeness

*For any* list of N videos being processed, the progress events SHALL:
- Contain sequential current values from 1 to N
- Maintain consistent total value of N across all events
- Include the correct video title corresponding to the current video being processed
- Include the video title in failure events when subtitle extraction fails

**Validates: Requirements 4.2, 4.3, 4.5**

### Property 7: Filename Pattern Conformance

*For any* timestamp value, the generated filename SHALL match the pattern "transkrip_final_[timestamp].txt" where timestamp is a valid numeric representation.

**Validates: Requirements 5.3**

### Property 8: UTF-8 Encoding Preservation

*For any* transcript content containing Unicode characters (including special characters, emoji, non-Latin scripts), the file writing process SHALL preserve UTF-8 encoding such that reading the file returns the original content without corruption.

**Validates: Requirements 5.4**

## Error Handling

### Error Categories

1. **Client-Side Validation Errors**
   - Empty playlist URL
   - Invalid URL format
   - **Handling**: Display inline error message, prevent form submission

2. **Network Errors**
   - Failed to fetch playlist metadata
   - Connection timeout
   - **Handling**: Display user-friendly error message, suggest retry

3. **YouTube API Errors**
   - Private or unavailable playlist
   - Invalid playlist ID
   - Rate limiting by YouTube
   - **Handling**: Display specific error message explaining the issue

4. **Subtitle Extraction Errors**
   - No subtitles available for a video
   - Unsupported subtitle format
   - **Handling**: Log warning, emit progress event with 'failed' status, continue processing

5. **Server Errors**
   - File system errors
   - Memory exhaustion
   - Unexpected exceptions
   - **Handling**: Log error details, send error event to client, clean up resources

### Error Recovery Strategies

- **Graceful Degradation**: If some videos fail, still generate transcript from successful videos
- **Language Fallback**: Try Indonesian first, fall back to English if unavailable
- **Timeout Protection**: Implement reasonable timeouts for external API calls
- **Resource Cleanup**: Ensure temporary files are deleted even when errors occur

### Error Response Format

```javascript
{
    type: 'error',
    code: 'PLAYLIST_NOT_FOUND' | 'NETWORK_ERROR' | 'INVALID_URL' | 'NO_TRANSCRIPTS' | 'SERVER_ERROR',
    message: 'User-friendly error message',
    details: 'Technical details for logging (optional)'
}
```

## Testing Strategy

### Overview

This feature requires a multi-layered testing approach combining unit tests, property-based tests, integration tests, and manual UI testing.

### Unit Tests

Unit tests will verify specific examples, edge cases, and error conditions for individual functions:

**URL Validation**:
- Test empty string rejection
- Test whitespace-only string rejection
- Test valid YouTube playlist URL acceptance
- Test invalid URL formats (missing domain, wrong domain, missing playlist parameter)

**Filename Generation**:
- Test filename pattern with known timestamp
- Test filename uniqueness across multiple calls

**Text Formatting**:
- Test playlist title formatting
- Test video header formatting
- Test transcript concatenation with known inputs

**Error Handling**:
- Test error event generation for different error types
- Test error message formatting

### Property-Based Tests

Property-based tests will verify universal properties across randomized inputs. Each test will run a minimum of 100 iterations.

**Test Framework**: fast-check (JavaScript property-based testing library)

**Property Test 1: Empty Input Validation**
- **Generator**: Arbitrary strings (empty, whitespace-only, mixed)
- **Property**: All empty/whitespace-only strings are rejected
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 1: For any input string that is empty or contains only whitespace characters, the URL validation function SHALL reject the input`

**Property Test 2: Invalid URL Format Detection**
- **Generator**: Arbitrary strings (random text, partial URLs, wrong domains)
- **Property**: All non-YouTube-playlist URLs are rejected
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 2: For any string that does not match the YouTube playlist URL format, the URL validation function SHALL identify it as invalid`

**Property Test 3: Processing Continuation After Failures**
- **Generator**: Lists of video objects with random success/failure flags
- **Property**: All videos are attempted regardless of previous failures
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 3: For any list of videos where some subset fails subtitle extraction, the transcript generator SHALL attempt to process all remaining videos`

**Property Test 4: Transcript Formatting Consistency**
- **Generator**: Random playlist titles and video/transcript pairs
- **Property**: Output contains playlist title at start, all video headers, and all transcripts in order
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 4: For any playlist with title T and list of videos V with their transcripts, the formatted output SHALL begin with playlist title and contain each video title as header before its transcript`

**Property Test 5: Rate Limiting Independence**
- **Generator**: Random sequences of success/failure outcomes
- **Property**: Delay function is called between each video regardless of outcome
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 5: For any sequence of video processing operations with mixed outcomes, the rate limiting delay SHALL be applied between each consecutive operation`

**Property Test 6: Progress Event Data Completeness**
- **Generator**: Random lists of videos (varying lengths)
- **Property**: Progress events have correct sequential numbering, consistent totals, and matching video titles
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 6: For any list of N videos being processed, the progress events SHALL contain sequential current values from 1 to N with correct video titles`

**Property Test 7: Filename Pattern Conformance**
- **Generator**: Random timestamp values
- **Property**: Generated filename matches pattern "transkrip_final_[timestamp].txt"
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 7: For any timestamp value, the generated filename SHALL match the pattern transkrip_final_[timestamp].txt`

**Property Test 8: UTF-8 Encoding Preservation**
- **Generator**: Random Unicode strings (emoji, special characters, non-Latin scripts)
- **Property**: Writing and reading preserves original content
- **Tag**: `Feature: youtube-playlist-transcript-webapp, Property 8: For any transcript content containing Unicode characters, the file writing process SHALL preserve UTF-8 encoding`

### Integration Tests

Integration tests will verify interactions with external libraries and services:

**YouTube Playlist Fetching**:
- Mock ytpl library
- Test successful playlist fetch
- Test error handling for invalid playlist
- Test error handling for network failures

**Subtitle Extraction**:
- Mock youtube-caption-extractor library
- Test Indonesian subtitle fetch
- Test English fallback when Indonesian unavailable
- Test handling when no subtitles available

**SSE Communication**:
- Test SSE connection establishment
- Test event streaming to client
- Test connection cleanup on completion/error

**File Download**:
- Test file serving via Express
- Test file cleanup after download
- Test handling of missing files

### Manual Testing

Manual testing will verify UI behavior and user experience:

**Responsive Design**:
- Test on desktop browsers (Chrome, Firefox, Safari)
- Test on mobile browsers (iOS Safari, Chrome Mobile)
- Verify layout at different viewport sizes
- Verify touch target sizes on mobile

**User Flow**:
- Enter valid playlist URL and verify complete flow
- Enter invalid URL and verify error message
- Monitor progress updates during generation
- Download and verify transcript file content
- Test with playlists of different sizes (small, medium, large)

**Error Scenarios**:
- Test with private playlist
- Test with invalid playlist ID
- Test with playlist containing videos without subtitles
- Test network interruption during processing

### Test Coverage Goals

- **Unit Test Coverage**: >80% of pure logic functions
- **Property Test Coverage**: All 8 correctness properties implemented
- **Integration Test Coverage**: All external library interactions
- **Manual Test Coverage**: All user-facing features and error scenarios

## Implementation Notes

### File Structure

```
project-root/
├── server.js                 # Express server entry point
├── services/
│   ├── transcriptService.js  # Core transcript generation logic
│   └── sseManager.js         # SSE connection management
├── utils/
│   ├── validation.js         # URL validation functions
│   └── formatting.js         # Text formatting functions
├── public/
│   ├── index.html           # Main HTML page
│   ├── styles.css           # Responsive CSS
│   └── app.js               # Client-side JavaScript
├── temp/                    # Temporary transcript files (gitignored)
├── tests/
│   ├── unit/               # Unit tests
│   ├── property/           # Property-based tests
│   └── integration/        # Integration tests
└── package.json

```

### Security Considerations

1. **Input Sanitization**: Validate and sanitize playlist URLs to prevent injection attacks
2. **Rate Limiting**: Implement server-side rate limiting to prevent abuse
3. **File Cleanup**: Automatically delete temporary transcript files after download or timeout
4. **Error Information**: Avoid exposing sensitive server information in error messages
5. **CORS**: Configure appropriate CORS headers if needed for cross-origin requests

### Performance Considerations

1. **Memory Management**: Stream large transcript files instead of loading entirely in memory
2. **Concurrent Requests**: Limit concurrent transcript generation requests to prevent server overload
3. **Timeout Handling**: Implement timeouts for long-running operations
4. **File Storage**: Implement cleanup job to remove old temporary files

### Deployment Considerations

1. **Environment Variables**: Use environment variables for configuration (port, temp directory path)
2. **Process Management**: Use PM2 or similar for process management in production
3. **Logging**: Implement structured logging for debugging and monitoring
4. **Health Checks**: Provide health check endpoint for monitoring

### Migration from CLI Script

The existing `gabung-transkrip.js` script provides the core logic that will be adapted:

**Reusable Components**:
- Playlist fetching logic (ytpl)
- Subtitle extraction with language fallback
- Rate limiting implementation (2-second delays)
- Text formatting and concatenation

**Required Changes**:
- Wrap logic in async function that accepts callback for progress updates
- Replace console.log with progress callback events
- Replace fs.writeFileSync with return of content for server handling
- Add error handling that emits events instead of console.error

**Migration Strategy**:
1. Extract core logic into `transcriptService.js`
2. Add progress callback parameter
3. Test service independently with mocked callbacks
4. Integrate with Express server and SSE
5. Build frontend interface
6. Perform end-to-end testing

