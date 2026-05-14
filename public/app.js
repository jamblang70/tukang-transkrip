// Client-side JavaScript for YouTube Playlist Transcript Generator

// DOM elements
const playlistForm = document.getElementById('playlistForm');
const playlistUrlInput = document.getElementById('playlistUrl');
const statusDiv = document.getElementById('status');
const progressDiv = document.getElementById('progress');
const downloadBtn = document.getElementById('downloadBtn');

// State
let currentEventSource = null;
let currentDownloadUrl = null;

/**
 * Task 12.1: Handle form submission
 * - Validate input and prevent empty submissions
 * - Display error message for empty playlist URL
 * - Generate unique session ID for each request
 * - Call connectSSE to establish SSE connection
 * - Send POST request to /api/generate with playlist URL
 * Validates: Requirements 1.3, 1.4, 1.5
 */
function handleFormSubmit(event) {
  event.preventDefault();
  
  // Get and trim the playlist URL
  const playlistUrl = playlistUrlInput.value.trim();
  
  // Validate that URL is not empty
  if (!playlistUrl) {
    showError('Please enter a YouTube playlist URL');
    return;
  }
  
  // Reset UI state
  resetUI();
  
  // Show loading status
  showStatus('Validating playlist URL...');
  
  // Send POST request to /api/generate
  fetch('/api/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ playlistUrl })
  })
    .then(response => {
      if (!response.ok) {
        return response.json().then(data => {
          throw new Error(data.message || 'Failed to start transcript generation');
        });
      }
      return response.json();
    })
    .then(data => {
      if (data.type === 'success' && data.sessionId) {
        // Establish SSE connection with the session ID
        connectSSE(data.sessionId);
      } else {
        throw new Error('Invalid response from server');
      }
    })
    .catch(error => {
      showError(error.message);
    });
}

/**
 * Task 12.2: Establish SSE connection and handle events
 * - Implement connectSSE function to establish EventSource connection
 * - Implement handleProgressEvent function to process different event types
 * - Handle 'start' event: display playlist title and total videos
 * - Handle 'progress' event: update current video number, title, and status
 * - Handle 'complete' event: enable download button with download URL
 * - Handle 'error' event: display error message to user
 * - Close SSE connection on completion or error
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 6.1, 6.2, 6.3, 6.4, 6.5
 */
function connectSSE(sessionId) {
  console.log('Connecting to SSE with sessionId:', sessionId);
  
  // Close any existing connection
  if (currentEventSource) {
    currentEventSource.close();
  }
  
  // Create new EventSource connection
  currentEventSource = new EventSource(`/api/progress/${sessionId}`);
  
  console.log('EventSource created');
  
  // Handle incoming messages
  currentEventSource.onmessage = function(event) {
    console.log('SSE message received:', event.data);
    try {
      const data = JSON.parse(event.data);
      console.log('Parsed data:', data);
      handleProgressEvent(data);
    } catch (error) {
      console.error('Failed to parse SSE event:', error);
    }
  };
  
  // Handle connection open
  currentEventSource.onopen = function() {
    console.log('SSE connection opened');
  };
  
  // Handle connection errors
  currentEventSource.onerror = function(error) {
    console.error('SSE connection error:', error);
    
    // Close the connection
    if (currentEventSource) {
      currentEventSource.close();
      currentEventSource = null;
    }
    
    // Only show error if we haven't already completed
    if (!currentDownloadUrl) {
      showError('Connection lost. Please try again.');
    }
  };
}

/**
 * Handle different types of progress events
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 6.1, 6.2, 6.3, 6.4, 6.5
 */
function handleProgressEvent(data) {
  switch (data.type) {
    case 'start':
      handleStartEvent(data);
      break;
    case 'progress':
      handleProgressUpdate(data);
      break;
    case 'complete':
      handleCompleteEvent(data);
      break;
    case 'error':
      handleErrorEvent(data);
      break;
    default:
      console.warn('Unknown event type:', data.type);
  }
}

/**
 * Handle 'start' event: display playlist title and total videos
 * Validates: Requirements 4.1, 1.5
 */
function handleStartEvent(data) {
  const { playlistTitle, totalVideos } = data;
  
  showStatus(`Processing playlist: ${playlistTitle}`);
  showProgress(`Starting to process ${totalVideos} video${totalVideos !== 1 ? 's' : ''}...`);
}

/**
 * Handle 'progress' event: update current video number, title, and status
 * Validates: Requirements 4.2, 4.3, 4.4, 4.5
 */
function handleProgressUpdate(data) {
  const { current, total, videoTitle, status } = data;
  
  let progressText = `Processing video ${current} of ${total}: ${videoTitle}`;
  
  if (status === 'success') {
    progressText += ' ✓';
  } else if (status === 'failed') {
    progressText += ' ⚠ (no subtitles available)';
  }
  
  showProgress(progressText);
}

/**
 * Handle 'complete' event: enable download button with download URL
 * Validates: Requirements 5.1
 */
function handleCompleteEvent(data) {
  const { downloadUrl, filename } = data;
  
  console.log('Complete event received:', data);
  console.log('Download URL:', downloadUrl);
  
  // Store download URL
  currentDownloadUrl = downloadUrl;
  
  console.log('currentDownloadUrl set to:', currentDownloadUrl);
  
  // Update status
  showStatus('Transcript generation complete!');
  showProgress('All videos processed successfully.');
  
  // Enable download button
  downloadBtn.classList.remove('hidden');
  downloadBtn.onclick = handleDownload;
  
  // Close SSE connection
  if (currentEventSource) {
    currentEventSource.close();
    currentEventSource = null;
  }
}

/**
 * Handle 'error' event: display error message to user
 * Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5
 */
function handleErrorEvent(data) {
  const { message } = data;
  
  showError(message || 'An error occurred during transcript generation');
  
  // Close SSE connection
  if (currentEventSource) {
    currentEventSource.close();
    currentEventSource = null;
  }
}

/**
 * Task 12.3: Implement download functionality
 * - Implement handleDownload function to trigger file download
 * - Create temporary anchor element with download URL
 * - Programmatically click anchor to start download
 * - Clean up temporary elements
 * Validates: Requirements 5.2
 */
function handleDownload() {
  console.log('handleDownload called');
  console.log('currentDownloadUrl:', currentDownloadUrl);
  
  if (!currentDownloadUrl) {
    showError('No file available for download');
    return;
  }
  
  // Create temporary anchor element
  const anchor = document.createElement('a');
  anchor.href = currentDownloadUrl;
  anchor.download = ''; // Let the server specify the filename via Content-Disposition header
  anchor.style.display = 'none';
  
  // Add to document, click, and remove
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  
  // Optional: Show feedback
  showStatus('Download started!');
}

/**
 * UI Helper Functions
 */

function showStatus(message) {
  statusDiv.textContent = message;
  statusDiv.classList.remove('hidden');
  statusDiv.classList.remove('error');
}

function showError(message) {
  statusDiv.textContent = message;
  statusDiv.classList.remove('hidden');
  statusDiv.classList.add('error');
}

function showProgress(message) {
  progressDiv.textContent = message;
  progressDiv.classList.remove('hidden');
}

function resetUI() {
  // Clear status and progress
  statusDiv.textContent = '';
  statusDiv.classList.add('hidden');
  statusDiv.classList.remove('error');
  
  progressDiv.textContent = '';
  progressDiv.classList.add('hidden');
  
  // Hide download button
  downloadBtn.classList.add('hidden');
  
  // Reset state
  currentDownloadUrl = null;
  
  // Close any existing SSE connection
  if (currentEventSource) {
    currentEventSource.close();
    currentEventSource = null;
  }
}

// Initialize event listeners
playlistForm.addEventListener('submit', handleFormSubmit);
