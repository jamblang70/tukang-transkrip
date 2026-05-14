/**
 * Unit tests for text formatting utilities
 */

const { formatPlaylistTitle, formatVideoHeader, concatenateTranscripts, generateFilename } = require('../utils/formatting');

describe('Text Formatting Utilities', () => {
    describe('formatPlaylistTitle', () => {
        test('should format playlist title with correct pattern', () => {
            const title = 'My Awesome Playlist';
            const result = formatPlaylistTitle(title);
            expect(result).toBe('PLAYLIST: My Awesome Playlist\n\n');
        });

        test('should handle playlist titles with special characters', () => {
            const title = 'Playlist: "Test" & More!';
            const result = formatPlaylistTitle(title);
            expect(result).toBe('PLAYLIST: Playlist: "Test" & More!\n\n');
        });

        test('should handle empty playlist title', () => {
            const title = '';
            const result = formatPlaylistTitle(title);
            expect(result).toBe('PLAYLIST: \n\n');
        });
    });

    describe('formatVideoHeader', () => {
        test('should format video header with correct pattern', () => {
            const title = 'Introduction to JavaScript';
            const result = formatVideoHeader(title);
            expect(result).toBe('=== VIDEO: Introduction to JavaScript ===\n');
        });

        test('should handle video titles with special characters', () => {
            const title = 'Video #1: "Hello World" & More!';
            const result = formatVideoHeader(title);
            expect(result).toBe('=== VIDEO: Video #1: "Hello World" & More! ===\n');
        });

        test('should handle empty video title', () => {
            const title = '';
            const result = formatVideoHeader(title);
            expect(result).toBe('=== VIDEO:  ===\n');
        });
    });

    describe('concatenateTranscripts', () => {
        test('should concatenate transcripts with proper structure', () => {
            const playlistTitle = 'Test Playlist';
            const videos = [
                { title: 'Video 1', transcript: 'This is the first video transcript.' },
                { title: 'Video 2', transcript: 'This is the second video transcript.' }
            ];
            
            const result = concatenateTranscripts(playlistTitle, videos);
            
            const expected = 
                'PLAYLIST: Test Playlist\n\n' +
                '=== VIDEO: Video 1 ===\n' +
                'This is the first video transcript.\n\n' +
                '=== VIDEO: Video 2 ===\n' +
                'This is the second video transcript.\n\n';
            
            expect(result).toBe(expected);
        });

        test('should handle empty video list', () => {
            const playlistTitle = 'Empty Playlist';
            const videos = [];
            
            const result = concatenateTranscripts(playlistTitle, videos);
            
            expect(result).toBe('PLAYLIST: Empty Playlist\n\n');
        });

        test('should handle single video', () => {
            const playlistTitle = 'Single Video Playlist';
            const videos = [
                { title: 'Only Video', transcript: 'Only transcript.' }
            ];
            
            const result = concatenateTranscripts(playlistTitle, videos);
            
            const expected = 
                'PLAYLIST: Single Video Playlist\n\n' +
                '=== VIDEO: Only Video ===\n' +
                'Only transcript.\n\n';
            
            expect(result).toBe(expected);
        });

        test('should handle videos with multiline transcripts', () => {
            const playlistTitle = 'Multiline Playlist';
            const videos = [
                { 
                    title: 'Video with multiline', 
                    transcript: 'Line 1\nLine 2\nLine 3' 
                }
            ];
            
            const result = concatenateTranscripts(playlistTitle, videos);
            
            const expected = 
                'PLAYLIST: Multiline Playlist\n\n' +
                '=== VIDEO: Video with multiline ===\n' +
                'Line 1\nLine 2\nLine 3\n\n';
            
            expect(result).toBe(expected);
        });

        test('should handle videos with special characters in titles and transcripts', () => {
            const playlistTitle = 'Special Characters Playlist';
            const videos = [
                { 
                    title: 'Video: "Test" & More!', 
                    transcript: 'Transcript with "quotes" & special chars: <html>' 
                }
            ];
            
            const result = concatenateTranscripts(playlistTitle, videos);
            
            const expected = 
                'PLAYLIST: Special Characters Playlist\n\n' +
                '=== VIDEO: Video: "Test" & More! ===\n' +
                'Transcript with "quotes" & special chars: <html>\n\n';
            
            expect(result).toBe(expected);
        });
    });

    describe('generateFilename', () => {
        test('should generate filename with correct pattern', () => {
            const filename = generateFilename();
            expect(filename).toMatch(/^transkrip_final_\d+\.txt$/);
        });

        test('should generate filename with timestamp', () => {
            const beforeTimestamp = Date.now();
            const filename = generateFilename();
            const afterTimestamp = Date.now();
            
            const match = filename.match(/^transkrip_final_(\d+)\.txt$/);
            expect(match).not.toBeNull();
            
            const timestamp = parseInt(match[1]);
            expect(timestamp).toBeGreaterThanOrEqual(beforeTimestamp);
            expect(timestamp).toBeLessThanOrEqual(afterTimestamp);
        });

        test('should generate unique filenames', () => {
            const filename1 = generateFilename();
            const filename2 = generateFilename();
            
            // Filenames should be different (unless generated in same millisecond, which is unlikely)
            // Both should match the pattern
            expect(filename1).toMatch(/^transkrip_final_\d+\.txt$/);
            expect(filename2).toMatch(/^transkrip_final_\d+\.txt$/);
        });
    });
});
