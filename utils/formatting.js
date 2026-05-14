/**
 * Text formatting utilities for YouTube playlist transcripts
 * Provides functions to format playlist titles, video headers, and concatenate transcripts
 */

/**
 * Format playlist title header
 * @param {string} playlistTitle - The title of the YouTube playlist
 * @returns {string} Formatted playlist title header with newlines
 */
function formatPlaylistTitle(playlistTitle) {
    return `PLAYLIST: ${playlistTitle}\n\n`;
}

/**
 * Format video section header
 * @param {string} videoTitle - The title of the video
 * @returns {string} Formatted video section header with newline
 */
function formatVideoHeader(videoTitle) {
    return `=== VIDEO: ${videoTitle} ===\n`;
}

/**
 * Concatenate transcripts with proper structure
 * @param {string} playlistTitle - The title of the playlist
 * @param {Array<{title: string, transcript: string}>} videos - Array of video objects with title and transcript
 * @returns {string} Fully formatted transcript content with playlist title and all video sections
 */
function concatenateTranscripts(playlistTitle, videos) {
    let content = formatPlaylistTitle(playlistTitle);
    
    for (const video of videos) {
        content += formatVideoHeader(video.title);
        content += `${video.transcript}\n\n`;
    }
    
    return content;
}

/**
 * Generate filename with timestamp pattern
 * @returns {string} Filename in format "transkrip_final_[timestamp].txt"
 */
function generateFilename() {
    const timestamp = Date.now();
    return `transkrip_final_${timestamp}.txt`;
}

module.exports = {
    formatPlaylistTitle,
    formatVideoHeader,
    concatenateTranscripts,
    generateFilename
};
