/**
 * Validation utilities for YouTube playlist URLs
 */

/**
 * Check if a string is empty or contains only whitespace characters
 * @param {string} str - The string to check
 * @returns {boolean} - True if empty or whitespace-only, false otherwise
 */
function isEmptyOrWhitespace(str) {
  if (typeof str !== 'string') {
    return true;
  }
  return str.trim().length === 0;
}

/**
 * Validate YouTube playlist URL format
 * @param {string} url - The URL to validate
 * @returns {object} - { valid: boolean, error: string|null }
 */
function validatePlaylistUrl(url) {
  // Check for empty or whitespace-only input
  if (isEmptyOrWhitespace(url)) {
    return {
      valid: false,
      error: 'Playlist URL cannot be empty'
    };
  }

  try {
    // Parse the URL
    const urlObj = new URL(url);
    
    // Check if domain is YouTube
    const validDomains = ['youtube.com', 'www.youtube.com', 'm.youtube.com'];
    if (!validDomains.includes(urlObj.hostname)) {
      return {
        valid: false,
        error: 'URL must be from youtube.com'
      };
    }

    // Check if URL contains playlist parameter
    const playlistId = urlObj.searchParams.get('list');
    if (!playlistId) {
      return {
        valid: false,
        error: 'URL must contain a playlist parameter (list=...)'
      };
    }

    // Playlist ID should not be empty
    if (playlistId.trim().length === 0) {
      return {
        valid: false,
        error: 'Playlist ID cannot be empty'
      };
    }

    return {
      valid: true,
      error: null
    };
  } catch (err) {
    // URL parsing failed - invalid URL format
    return {
      valid: false,
      error: 'Invalid URL format'
    };
  }
}

module.exports = {
  isEmptyOrWhitespace,
  validatePlaylistUrl
};
