# Requirements Document

## Introduction

This document specifies the requirements for converting an existing Node.js command-line script into a web application. The web application will allow users to input a YouTube playlist URL through a browser interface and download a text file containing transcripts from all videos in the playlist.

## Glossary

- **Web_Application**: The browser-based system that provides a user interface for transcript generation
- **Transcript_Generator**: The backend service that fetches and processes YouTube video transcripts
- **Playlist_URL**: A valid YouTube playlist link provided by the user
- **Transcript_File**: A text file containing concatenated transcripts from all videos in a playlist
- **User**: A person accessing the web application through a browser
- **Video_ID**: The unique identifier for a YouTube video
- **Subtitle_Service**: The youtube-caption-extractor library used to fetch video captions

## Requirements

### Requirement 1: Web Interface for Playlist Input

**User Story:** As a user, I want to enter a YouTube playlist URL in a web form, so that I can generate transcripts without using the command line.

#### Acceptance Criteria

1. THE Web_Application SHALL display an input field for Playlist_URL
2. THE Web_Application SHALL display a submit button to initiate transcript generation
3. WHEN the submit button is clicked, THE Web_Application SHALL validate that the Playlist_URL is not empty
4. WHEN the Playlist_URL is empty, THE Web_Application SHALL display an error message to the User
5. THE Web_Application SHALL display the playlist title after successful URL validation

### Requirement 2: Transcript Generation from Playlist

**User Story:** As a user, I want the system to fetch transcripts from all videos in my playlist, so that I can have all content in one file.

#### Acceptance Criteria

1. WHEN a valid Playlist_URL is submitted, THE Transcript_Generator SHALL fetch the playlist metadata using the ytpl library
2. FOR ALL videos in the playlist, THE Transcript_Generator SHALL attempt to fetch subtitles in Indonesian language first
3. IF Indonesian subtitles are not available for a video, THEN THE Transcript_Generator SHALL attempt to fetch English subtitles
4. IF no subtitles are available for a video, THEN THE Transcript_Generator SHALL log the failure and continue processing remaining videos
5. THE Transcript_Generator SHALL concatenate all successfully fetched transcripts into a single text output
6. THE Transcript_Generator SHALL include the playlist title at the beginning of the Transcript_File
7. THE Transcript_Generator SHALL include each video title as a section header before its transcript

### Requirement 3: Rate Limiting and IP Protection

**User Story:** As a system operator, I want the application to implement rate limiting, so that the service avoids being blocked by YouTube.

#### Acceptance Criteria

1. WHEN processing multiple videos, THE Transcript_Generator SHALL wait 2 seconds between consecutive subtitle fetch requests
2. THE Transcript_Generator SHALL implement the delay before each Video_ID subtitle request
3. THE Transcript_Generator SHALL maintain the rate limit regardless of subtitle fetch success or failure

### Requirement 4: Progress Feedback

**User Story:** As a user, I want to see real-time progress while transcripts are being generated, so that I know the system is working and how long it will take.

#### Acceptance Criteria

1. WHEN transcript generation starts, THE Web_Application SHALL display a progress indicator
2. WHILE processing videos, THE Web_Application SHALL display the current video number and total video count
3. WHILE processing videos, THE Web_Application SHALL display the title of the video currently being processed
4. WHEN a video transcript is successfully fetched, THE Web_Application SHALL update the progress indicator
5. WHEN a video transcript fails to fetch, THE Web_Application SHALL display a warning message with the video title

### Requirement 5: File Download

**User Story:** As a user, I want to download the generated transcript file, so that I can save and use the content offline.

#### Acceptance Criteria

1. WHEN transcript generation completes successfully, THE Web_Application SHALL enable a download button
2. WHEN the download button is clicked, THE Web_Application SHALL trigger a file download in the User's browser
3. THE Transcript_File SHALL be named with the pattern "transkrip_final_[timestamp].txt"
4. THE Transcript_File SHALL contain UTF-8 encoded text
5. THE Transcript_File SHALL be formatted with video titles as section headers followed by their transcript text

### Requirement 6: Error Handling

**User Story:** As a user, I want to receive clear error messages when something goes wrong, so that I understand what happened and can take corrective action.

#### Acceptance Criteria

1. WHEN an invalid Playlist_URL is provided, THE Web_Application SHALL display an error message indicating the URL is invalid
2. WHEN the playlist cannot be fetched due to network issues, THE Web_Application SHALL display a network error message
3. WHEN the playlist is private or unavailable, THE Web_Application SHALL display an appropriate error message
4. IF all videos in a playlist fail to fetch transcripts, THEN THE Web_Application SHALL display a message indicating no transcripts were available
5. WHEN an unexpected error occurs, THE Web_Application SHALL display a generic error message and log the error details

### Requirement 7: User Interface Responsiveness

**User Story:** As a user, I want the web interface to work on different devices, so that I can use it on desktop or mobile.

#### Acceptance Criteria

1. THE Web_Application SHALL display correctly on desktop browsers with viewport width greater than 768 pixels
2. THE Web_Application SHALL display correctly on mobile browsers with viewport width less than or equal to 768 pixels
3. THE Web_Application SHALL maintain readable text sizes across different screen sizes
4. THE Web_Application SHALL maintain usable button sizes for touch interfaces on mobile devices

### Requirement 8: Technology Stack Compatibility

**User Story:** As a developer, I want the web application to reuse existing dependencies, so that migration from the command-line script is straightforward.

#### Acceptance Criteria

1. THE Transcript_Generator SHALL use the ytpl library version 2.3.0 or higher for playlist fetching
2. THE Transcript_Generator SHALL use the youtube-caption-extractor library version 1.10.1 or higher for subtitle extraction
3. THE Web_Application SHALL run on Node.js runtime
4. THE Web_Application SHALL serve static HTML, CSS, and JavaScript files to the browser
