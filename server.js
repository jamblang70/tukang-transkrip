const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const { validatePlaylistUrl } = require('./utils/validation');
const TranscriptService = require('./services/transcriptService');
const SSEManager = require('./services/sseManager');

// Load environment variables
require('dotenv').config();

// Configuration from environment variables
const PORT = process.env.PORT || 3000;
const TEMP_DIR = process.env.TEMP_DIR || './temp';
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX || '10', 10);

// Initialize Express app
const app = express();

// Initialize services
const sseManager = new SSEManager();
const transcriptService = new TranscriptService();

// Configure middleware
app.use(express.json()); // JSON body parser middleware
app.use(express.static(path.join(__dirname, 'public'))); // Static file serving for public/ directory

// API routes will be added in subsequent tasks (8.2, 8.3, 8.4)

// POST /api/generate - Start transcript generation (Task 8.2)
app.post('/api/generate', async (req, res) => {
  try {
    // 1. Validate playlist URL
    const { playlistUrl } = req.body;
    const validation = validatePlaylistUrl(playlistUrl);
    
    if (!validation.valid) {
      return res.status(400).json({
        type: 'error',
        code: 'INVALID_URL',
        message: validation.error
      });
    }
    
    // 2. Generate unique session ID
    const sessionId = uuidv4();
    
    // 3. Send session ID to client immediately
    res.json({
      type: 'success',
      sessionId: sessionId
    });
    
    // 4. Start transcript generation asynchronously with progress callback
    // Progress callback sends events via SSE
    const progressCallback = (event) => {
      sseManager.sendEvent(sessionId, event);
    };
    
    // Run generation in background
    (async () => {
      try {
        const { filename, content } = await transcriptService.generateTranscripts(
          playlistUrl,
          progressCallback
        );
        
        // 5. Save generated transcript to temp/ directory
        const filePath = path.join(__dirname, TEMP_DIR, filename);
        await fs.writeFile(filePath, content, 'utf-8');
        
        // Send completion event with download URL
        sseManager.sendEvent(sessionId, {
          type: 'complete',
          filename: filename,
          downloadUrl: `/api/download/${filename}`
        });
        
        // 6. Clean up SSE connection after completion
        setTimeout(() => {
          sseManager.removeConnection(sessionId);
        }, 1000);
        
      } catch (error) {
        // 5. Handle errors and send error events via SSE
        console.error('Transcript generation error:', error);
        
        sseManager.sendEvent(sessionId, {
          type: 'error',
          message: error.message || 'Failed to generate transcripts'
        });
        
        // 6. Clean up SSE connection after error
        setTimeout(() => {
          sseManager.removeConnection(sessionId);
        }, 1000);
      }
    })();
    
  } catch (error) {
    console.error('Request handling error:', error);
    res.status(500).json({
      type: 'error',
      code: 'SERVER_ERROR',
      message: 'Internal server error'
    });
  }
});

// GET /api/progress/:sessionId - SSE endpoint for progress updates (Task 8.3)
app.get('/api/progress/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  // Register connection with SSE manager (this sets up SSE headers)
  sseManager.addConnection(sessionId, res);
  
  // Keep connection alive with periodic heartbeat (every 30 seconds)
  const heartbeatInterval = setInterval(() => {
    // Send heartbeat comment to keep connection alive
    // SSE comments start with ':' and are ignored by EventSource
    if (!res.writableEnded) {
      res.write(': heartbeat\n\n');
    } else {
      clearInterval(heartbeatInterval);
    }
  }, 30000);
  
  // Register heartbeat with SSE manager for cleanup
  sseManager.addHeartbeat(sessionId, heartbeatInterval);
  
  // Handle connection close and cleanup
  req.on('close', () => {
    clearInterval(heartbeatInterval);
    sseManager.removeConnection(sessionId);
  });
  
  res.on('close', () => {
    clearInterval(heartbeatInterval);
    sseManager.removeConnection(sessionId);
  });
});

// GET /api/download/:filename - Download generated transcript file (Task 8.4)
app.get('/api/download/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    
    // 1. Validate filename to prevent directory traversal attacks
    // Only allow alphanumeric characters, underscores, hyphens, and dots
    // Must end with .txt extension
    const filenameRegex = /^[a-zA-Z0-9_-]+\.txt$/;
    if (!filenameRegex.test(filename)) {
      return res.status(400).json({
        type: 'error',
        code: 'INVALID_FILENAME',
        message: 'Invalid filename format'
      });
    }
    
    // 2. Check if file exists in temp/ directory
    const filePath = path.join(__dirname, TEMP_DIR, filename);
    
    try {
      await fs.access(filePath);
    } catch (err) {
      return res.status(404).json({
        type: 'error',
        code: 'FILE_NOT_FOUND',
        message: 'Transcript file not found'
      });
    }
    
    // 3. Set appropriate headers for file download
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    // 4. Stream file to client
    const fileStream = require('fs').createReadStream(filePath);
    
    fileStream.on('error', (err) => {
      console.error('File stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({
          type: 'error',
          code: 'DOWNLOAD_ERROR',
          message: 'Failed to download file'
        });
      }
    });
    
    fileStream.on('end', async () => {
      // 5. Delete file after successful download
      try {
        await fs.unlink(filePath);
        console.log(`Deleted temporary file: ${filename}`);
      } catch (err) {
        console.error('Failed to delete temporary file:', err);
      }
    });
    
    fileStream.pipe(res);
    
  } catch (error) {
    console.error('Download endpoint error:', error);
    res.status(500).json({
      type: 'error',
      code: 'SERVER_ERROR',
      message: 'Internal server error'
    });
  }
});

// Error handling middleware (must be last)
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  // Send appropriate error response
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  
  res.status(statusCode).json({
    type: 'error',
    code: err.code || 'SERVER_ERROR',
    message: message
  });
});

// Start server only if not being imported as a module (for testing)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Access the application at http://localhost:${PORT}`);
  });
}

module.exports = app;
