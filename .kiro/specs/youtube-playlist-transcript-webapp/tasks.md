# Implementation Plan: YouTube Playlist Transcript Web Application

## Overview

This implementation plan converts the existing Node.js command-line transcript generator into a web application with a browser-based interface. The implementation will reuse existing dependencies (ytpl, youtube-caption-extractor) and add Express.js for the web server, Server-Sent Events for real-time progress updates, and a responsive frontend.

## Tasks

- [x] 1. Set up project structure and dependencies
  - Create directory structure (services/, utils/, public/, temp/, tests/)
  - Add Express.js dependency to package.json
  - Add fast-check dependency for property-based testing
  - Add uuid dependency for session ID generation
  - Create .gitignore entry for temp/ directory
  - _Requirements: 8.3, 8.4_

- [x] 2. Implement URL validation utility
  - [x] 2.1 Create validation.js with URL validation functions
    - Implement function to check for empty/whitespace-only strings
    - Implement function to validate YouTube playlist URL format
    - Export validation functions for use in server and tests
    - _Requirements: 1.3, 6.1_
  
  - [ ]* 2.2 Write property test for empty input validation
    - **Property 1: Empty Input Validation**
    - **Validates: Requirements 1.3**
    - Test that all empty/whitespace-only strings are rejected
    - Use fast-check to generate arbitrary strings
    - _Requirements: 1.3_
  
  - [ ]* 2.3 Write property test for invalid URL format detection
    - **Property 2: Invalid URL Format Detection**
    - **Validates: Requirements 6.1**
    - Test that non-YouTube-playlist URLs are rejected
    - Use fast-check to generate random strings and partial URLs
    - _Requirements: 6.1_
  
  - [ ]* 2.4 Write unit tests for URL validation
    - Test specific valid YouTube playlist URL formats
    - Test specific invalid formats (missing domain, wrong domain, missing playlist parameter)
    - Test edge cases (special characters, encoded URLs)
    - _Requirements: 1.3, 6.1_

- [x] 3. Implement text formatting utility
  - [x] 3.1 Create formatting.js with text formatting functions
    - Implement function to format playlist title header
    - Implement function to format video section headers
    - Implement function to concatenate transcripts with proper structure
    - Export formatting functions
    - _Requirements: 2.6, 2.7, 5.5_
  
  - [ ]* 3.2 Write property test for transcript formatting consistency
    - **Property 4: Transcript Formatting Consistency**
    - **Validates: Requirements 2.5, 2.6, 2.7, 5.5**
    - Test that output contains playlist title at start, all video headers, and transcripts in order
    - Use fast-check to generate random playlist titles and video/transcript pairs
    - _Requirements: 2.5, 2.6, 2.7, 5.5_
  
  - [ ]* 3.3 Write unit tests for text formatting
    - Test playlist title formatting with specific examples
    - Test video header formatting with special characters
    - Test transcript concatenation with multiple videos
    - _Requirements: 2.6, 2.7, 5.5_

- [x] 4. Implement transcript generation service
  - [x] 4.1 Create transcriptService.js with core transcript generation logic
    - Migrate playlist fetching logic from gabung-transkrip.js
    - Implement progress callback mechanism for event emission
    - Implement Indonesian subtitle fetch with English fallback
    - Implement 2-second rate limiting between video requests
    - Handle subtitle extraction failures gracefully (continue processing)
    - Return filename and content instead of writing to file directly
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3_
  
  - [ ]* 4.2 Write property test for processing continuation after failures
    - **Property 3: Processing Continuation After Failures**
    - **Validates: Requirements 2.4**
    - Test that all videos are attempted regardless of previous failures
    - Use fast-check to generate lists of video objects with random success/failure flags
    - Mock subtitle extraction to simulate failures
    - _Requirements: 2.4_
  
  - [ ]* 4.3 Write property test for rate limiting independence
    - **Property 5: Rate Limiting Independence**
    - **Validates: Requirements 3.3**
    - Test that delay is applied between each operation regardless of success/failure
    - Use fast-check to generate random sequences of outcomes
    - Mock sleep function to verify call count
    - _Requirements: 3.3_
  
  - [ ]* 4.4 Write property test for progress event data completeness
    - **Property 6: Progress Event Data Completeness**
    - **Validates: Requirements 4.2, 4.3, 4.5**
    - Test that progress events have correct sequential numbering and video titles
    - Use fast-check to generate random lists of videos
    - Verify all progress callbacks contain required data
    - _Requirements: 4.2, 4.3, 4.5_
  
  - [ ]* 4.5 Write integration tests for transcript service
    - Mock ytpl library to return test playlist data
    - Mock youtube-caption-extractor to return test subtitles
    - Test successful transcript generation flow
    - Test error handling for invalid playlist
    - Test error handling for network failures
    - Test language fallback (Indonesian to English)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 8.1, 8.2_

- [x] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement filename generation utility
  - [x] 6.1 Add filename generation function to formatting.js
    - Implement function to generate filename with timestamp pattern
    - Use Date.now() for timestamp
    - Return filename in format "transkrip_final_[timestamp].txt"
    - _Requirements: 5.3_
  
  - [ ]* 6.2 Write property test for filename pattern conformance
    - **Property 7: Filename Pattern Conformance**
    - **Validates: Requirements 5.3**
    - Test that generated filename matches pattern for any timestamp
    - Use fast-check to generate random timestamp values
    - _Requirements: 5.3_
  
  - [ ]* 6.3 Write unit tests for filename generation
    - Test filename pattern with known timestamp
    - Test filename uniqueness across multiple calls
    - _Requirements: 5.3_

- [x] 7. Implement SSE connection manager
  - [x] 7.1 Create sseManager.js with SSE connection management
    - Implement addConnection method to register new SSE connections
    - Implement sendEvent method to send events to specific sessions
    - Implement removeConnection method for cleanup
    - Store connections in Map with sessionId as key
    - Handle connection close events
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [ ]* 7.2 Write integration tests for SSE manager
    - Test connection registration and event sending
    - Test connection cleanup on close
    - Test handling of multiple concurrent connections
    - Mock Express response object for testing
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 8. Implement Express server with API routes
  - [x] 8.1 Create server.js with Express application setup
    - Initialize Express app
    - Configure static file serving for public/ directory
    - Configure JSON body parser middleware
    - Set up error handling middleware
    - Configure server port from environment variable (default 3000)
    - _Requirements: 8.3, 8.4_
  
  - [x] 8.2 Implement POST /api/generate endpoint
    - Validate playlist URL using validation utility
    - Generate unique session ID using uuid
    - Start transcript generation with progress callback
    - Save generated transcript to temp/ directory
    - Handle errors and send error events via SSE
    - Clean up resources on completion or error
    - _Requirements: 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 6.1, 6.2, 6.3, 6.5_
  
  - [x] 8.3 Implement GET /api/progress/:sessionId endpoint
    - Set up SSE headers (Content-Type: text/event-stream)
    - Register connection with SSE manager
    - Keep connection alive with periodic heartbeat
    - Handle connection close and cleanup
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [x] 8.4 Implement GET /api/download/:filename endpoint
    - Validate filename to prevent directory traversal attacks
    - Check if file exists in temp/ directory
    - Set appropriate headers for file download (Content-Type, Content-Disposition)
    - Stream file to client
    - Delete file after successful download
    - Handle errors for missing files
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [ ]* 8.5 Write integration tests for API endpoints
    - Test POST /api/generate with valid and invalid URLs
    - Test GET /api/progress/:sessionId SSE connection
    - Test GET /api/download/:filename file serving
    - Test error handling for all endpoints
    - Mock transcript service for testing
    - _Requirements: 1.3, 1.4, 2.1, 4.1, 5.1, 5.2, 6.1, 6.2, 6.3_

- [x] 9. Checkpoint - Ensure backend tests pass
  - Ensure all backend tests pass, ask the user if questions arise.

- [x] 10. Implement frontend HTML structure
  - [x] 10.1 Create public/index.html with responsive layout
    - Add viewport meta tag for mobile responsiveness
    - Create form with playlist URL input field
    - Add submit button for form
    - Create status display area (initially hidden)
    - Create progress display area (initially hidden)
    - Create download button (initially hidden)
    - Link to styles.css and app.js
    - _Requirements: 1.1, 1.2, 4.1, 5.1, 7.1, 7.2_

- [x] 11. Implement frontend CSS styling
  - [x] 11.1 Create public/styles.css with responsive design
    - Style container with centered layout for desktop (max-width 600px)
    - Style form with input field and button
    - Style status and progress display areas
    - Style download button
    - Add mobile-specific styles for viewport ≤768px (full-width, larger touch targets)
    - Ensure readable text sizes across screen sizes
    - Add loading/spinner animations for progress indicator
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 12. Implement frontend JavaScript functionality
  - [x] 12.1 Create public/app.js with form handling
    - Implement handleFormSubmit function to validate input and prevent empty submissions
    - Display error message for empty playlist URL
    - Generate unique session ID for each request
    - Call connectSSE to establish SSE connection
    - Send POST request to /api/generate with playlist URL
    - _Requirements: 1.3, 1.4, 1.5_
  
  - [x] 12.2 Implement SSE connection and event handling
    - Implement connectSSE function to establish EventSource connection
    - Implement handleProgressEvent function to process different event types
    - Handle 'start' event: display playlist title and total videos
    - Handle 'progress' event: update current video number, title, and status
    - Handle 'complete' event: enable download button with download URL
    - Handle 'error' event: display error message to user
    - Close SSE connection on completion or error
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 12.3 Implement download functionality
    - Implement handleDownload function to trigger file download
    - Create temporary anchor element with download URL
    - Programmatically click anchor to start download
    - Clean up temporary elements
    - _Requirements: 5.2_

- [x] 13. Implement UTF-8 encoding handling
  - [x] 13.1 Add UTF-8 encoding to file operations
    - Ensure fs.writeFile uses UTF-8 encoding option
    - Ensure Express response headers specify UTF-8 charset
    - Test with Unicode characters (emoji, special characters, non-Latin scripts)
    - _Requirements: 5.4_
  
  - [ ]* 13.2 Write property test for UTF-8 encoding preservation
    - **Property 8: UTF-8 Encoding Preservation**
    - **Validates: Requirements 5.4**
    - Test that writing and reading preserves original content
    - Use fast-check to generate random Unicode strings
    - Write to file and read back to verify content matches
    - _Requirements: 5.4_

- [x] 14. Implement error handling across all components
  - [x] 14.1 Add comprehensive error handling to server
    - Add try-catch blocks around all async operations
    - Implement error event emission for client notification
    - Add error logging for debugging
    - Ensure resource cleanup on errors (temp files, SSE connections)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 14.2 Add user-friendly error messages to frontend
    - Display specific error messages for different error types
    - Add error message for invalid playlist URL
    - Add error message for network issues
    - Add error message for private/unavailable playlists
    - Add error message when no transcripts are available
    - Add generic error message for unexpected errors
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 15. Implement file cleanup and resource management
  - [x] 15.1 Add automatic file cleanup after download
    - Delete transcript file after successful download
    - Implement cleanup on error conditions
    - _Requirements: 5.2_
  
  - [x] 15.2 Add scheduled cleanup for old temporary files
    - Implement cleanup job to remove files older than 1 hour
    - Run cleanup job periodically (every 15 minutes)
    - Log cleanup operations
    - _Requirements: 5.2_

- [x] 16. Add security measures
  - [x] 16.1 Implement input sanitization
    - Sanitize playlist URL to prevent injection attacks
    - Validate filename parameter in download endpoint to prevent directory traversal
    - Add Content-Security-Policy headers
    - _Requirements: 6.1_
  
  - [x] 16.2 Implement rate limiting
    - Add rate limiting middleware to prevent abuse
    - Limit requests per IP address (e.g., 10 requests per hour)
    - Return 429 status code when rate limit exceeded
    - _Requirements: 3.1, 3.2, 3.3_

- [x] 17. Checkpoint - Ensure all tests pass and manual testing
  - Ensure all tests pass, ask the user if questions arise.

- [x] 18. Add configuration and deployment setup
  - [x] 18.1 Add environment variable configuration
    - Create .env.example file with configuration options
    - Add PORT environment variable (default 3000)
    - Add TEMP_DIR environment variable (default ./temp)
    - Add RATE_LIMIT_MAX environment variable (default 10)
    - Load environment variables in server.js
    - _Requirements: 8.3_
  
  - [x] 18.2 Add startup script to package.json
    - Add "start" script to run server with node
    - Add "dev" script to run server with nodemon for development
    - Update "test" script to run all tests
    - _Requirements: 8.3_
  
  - [x] 18.3 Create README.md with setup and usage instructions
    - Document installation steps (npm install)
    - Document how to run the server (npm start)
    - Document environment variables
    - Document API endpoints
    - Add usage examples
    - _Requirements: 8.3, 8.4_

- [x] 19. Final integration and end-to-end testing
  - [x] 19.1 Test complete user flow with real YouTube playlist
    - Start server and open browser
    - Enter valid playlist URL and verify complete flow
    - Monitor progress updates during generation
    - Download and verify transcript file content
    - Test with playlists of different sizes
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5_
  
  - [x] 19.2 Test error scenarios
    - Test with invalid playlist URL
    - Test with private playlist
    - Test with playlist containing videos without subtitles
    - Verify appropriate error messages are displayed
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 19.3 Test responsive design on different devices
    - Test on desktop browsers (Chrome, Firefox, Safari)
    - Test on mobile browsers (iOS Safari, Chrome Mobile)
    - Verify layout at different viewport sizes
    - Verify touch target sizes on mobile
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 20. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Integration tests verify interactions with external libraries and API endpoints
- Manual testing ensures UI/UX quality and responsive design
- The implementation reuses existing dependencies (ytpl, youtube-caption-extractor) and core logic from gabung-transkrip.js
- All code will be written in JavaScript/Node.js to match the existing codebase and design specifications
