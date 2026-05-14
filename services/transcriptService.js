/**
 * Transcript Service
 * Core service for generating transcripts from YouTube playlists
 * Migrated from gabung-transkrip.js with progress callback support
 */

const ytpl = require('ytpl');
const { getSubtitles } = require('youtube-caption-extractor');
const { formatPlaylistTitle, formatVideoHeader } = require('../utils/formatting');

/**
 * Sleep utility for rate limiting
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * TranscriptService class
 * Handles YouTube playlist transcript generation with progress tracking
 */
class TranscriptService {
    /**
     * Generate transcripts from a YouTube playlist
     * @param {string} playlistUrl - YouTube playlist URL
     * @param {Function} progressCallback - Called with progress events
     * @returns {Promise<{filename: string, content: string}>}
     */
    async generateTranscripts(playlistUrl, progressCallback) {
        try {
            // 1. Fetch playlist metadata using ytpl
            const playlist = await ytpl(playlistUrl);
            
            // 2. Emit start event
            progressCallback({
                type: 'start',
                playlistTitle: playlist.title,
                totalVideos: playlist.items.length
            });
            
            // 3. Initialize transcript content with playlist title
            let content = formatPlaylistTitle(playlist.title);
            
            // 4. Process each video
            for (const [index, item] of playlist.items.entries()) {
                try {
                    // Try Indonesian subtitles first
                    const subtitles = await getSubtitles({
                        videoID: item.id,
                        lang: 'id'
                    });
                    
                    const text = subtitles.map(s => s.text).join(' ');
                    content += formatVideoHeader(item.title);
                    content += `${text}\n\n`;
                    
                    // Emit success progress event
                    progressCallback({
                        type: 'progress',
                        current: index + 1,
                        total: playlist.items.length,
                        videoTitle: item.title,
                        status: 'success'
                    });
                    
                } catch (err) {
                    // Fallback to English subtitles
                    try {
                        const subEn = await getSubtitles({
                            videoID: item.id,
                            lang: 'en'
                        });
                        
                        const textEn = subEn.map(s => s.text).join(' ');
                        content += formatVideoHeader(item.title);
                        content += `${textEn}\n\n`;
                        
                        // Emit success progress event (English fallback succeeded)
                        progressCallback({
                            type: 'progress',
                            current: index + 1,
                            total: playlist.items.length,
                            videoTitle: item.title,
                            status: 'success'
                        });
                        
                    } catch (errEn) {
                        // Both languages failed - emit failure event and continue
                        progressCallback({
                            type: 'progress',
                            current: index + 1,
                            total: playlist.items.length,
                            videoTitle: item.title,
                            status: 'failed'
                        });
                    }
                }
                
                // 5. Rate limiting: 2-second delay between requests
                // Apply delay after each video, regardless of success or failure
                if (index < playlist.items.length - 1) {
                    await sleep(2000);
                }
            }
            
            // 6. Generate filename and return
            const filename = `transkrip_final_${Date.now()}.txt`;
            
            // Don't emit complete event here - let server.js handle it with downloadUrl
            
            return { filename, content };
            
        } catch (err) {
            // Handle playlist fetching errors
            progressCallback({
                type: 'error',
                message: err.message || 'Failed to fetch playlist'
            });
            
            throw err;
        }
    }
}

module.exports = TranscriptService;
