/**
 * Unit tests for TranscriptService
 * Tests core transcript generation logic with mocked dependencies
 */

const TranscriptService = require('../services/transcriptService');

// Mock dependencies
jest.mock('ytpl');
jest.mock('youtube-caption-extractor');
jest.mock('../utils/formatting');

const ytpl = require('ytpl');
const { getSubtitles } = require('youtube-caption-extractor');
const { formatPlaylistTitle, formatVideoHeader } = require('../utils/formatting');

describe('TranscriptService', () => {
    let service;
    let progressCallback;

    beforeEach(() => {
        service = new TranscriptService();
        progressCallback = jest.fn();
        
        // Setup default mocks
        formatPlaylistTitle.mockImplementation((title) => `PLAYLIST: ${title}\n\n`);
        formatVideoHeader.mockImplementation((title) => `=== VIDEO: ${title} ===\n`);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('generateTranscripts', () => {
        test('should emit start event with playlist metadata', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'Test Playlist',
                items: [
                    { id: 'video1', title: 'Video 1' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles.mockResolvedValue([
                { text: 'Hello' },
                { text: 'World' }
            ]);

            // Act
            await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            expect(progressCallback).toHaveBeenCalledWith({
                type: 'start',
                playlistTitle: 'Test Playlist',
                totalVideos: 1
            });
        });

        test('should fetch Indonesian subtitles first', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'Test Playlist',
                items: [
                    { id: 'video1', title: 'Video 1' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles.mockResolvedValue([
                { text: 'Halo' },
                { text: 'Dunia' }
            ]);

            // Act
            await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            expect(getSubtitles).toHaveBeenCalledWith({
                videoID: 'video1',
                lang: 'id'
            });
        });

        test('should fallback to English subtitles when Indonesian fails', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'Test Playlist',
                items: [
                    { id: 'video1', title: 'Video 1' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles
                .mockRejectedValueOnce(new Error('Indonesian not available'))
                .mockResolvedValueOnce([
                    { text: 'Hello' },
                    { text: 'World' }
                ]);

            // Act
            await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            expect(getSubtitles).toHaveBeenCalledTimes(2);
            expect(getSubtitles).toHaveBeenNthCalledWith(1, {
                videoID: 'video1',
                lang: 'id'
            });
            expect(getSubtitles).toHaveBeenNthCalledWith(2, {
                videoID: 'video1',
                lang: 'en'
            });
        });

        test('should emit failed status when both languages fail', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'Test Playlist',
                items: [
                    { id: 'video1', title: 'Video 1' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles.mockRejectedValue(new Error('No subtitles available'));

            // Act
            await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            expect(progressCallback).toHaveBeenCalledWith({
                type: 'progress',
                current: 1,
                total: 1,
                videoTitle: 'Video 1',
                status: 'failed'
            });
        });

        test('should continue processing after subtitle extraction failure', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'Test Playlist',
                items: [
                    { id: 'video1', title: 'Video 1' },
                    { id: 'video2', title: 'Video 2' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles
                .mockRejectedValueOnce(new Error('No subtitles'))
                .mockRejectedValueOnce(new Error('No subtitles'))
                .mockResolvedValueOnce([{ text: 'Success' }]);

            // Act
            await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            expect(progressCallback).toHaveBeenCalledWith({
                type: 'progress',
                current: 1,
                total: 2,
                videoTitle: 'Video 1',
                status: 'failed'
            });
            expect(progressCallback).toHaveBeenCalledWith({
                type: 'progress',
                current: 2,
                total: 2,
                videoTitle: 'Video 2',
                status: 'success'
            });
        });

        test('should emit complete event with filename', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'Test Playlist',
                items: [
                    { id: 'video1', title: 'Video 1' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles.mockResolvedValue([{ text: 'Test' }]);

            // Act
            await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            const completeCall = progressCallback.mock.calls.find(
                call => call[0].type === 'complete'
            );
            expect(completeCall).toBeDefined();
            expect(completeCall[0].filename).toMatch(/^transkrip_final_\d+\.txt$/);
        });

        test('should return filename and content', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'Test Playlist',
                items: [
                    { id: 'video1', title: 'Video 1' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles.mockResolvedValue([
                { text: 'Hello' },
                { text: 'World' }
            ]);

            // Act
            const result = await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            expect(result).toHaveProperty('filename');
            expect(result).toHaveProperty('content');
            expect(result.filename).toMatch(/^transkrip_final_\d+\.txt$/);
            expect(result.content).toContain('PLAYLIST: Test Playlist');
            expect(result.content).toContain('=== VIDEO: Video 1 ===');
            expect(result.content).toContain('Hello World');
        });

        test('should emit error event when playlist fetch fails', async () => {
            // Arrange
            ytpl.mockRejectedValue(new Error('Playlist not found'));

            // Act & Assert
            await expect(
                service.generateTranscripts('https://youtube.com/playlist?list=invalid', progressCallback)
            ).rejects.toThrow('Playlist not found');

            expect(progressCallback).toHaveBeenCalledWith({
                type: 'error',
                message: 'Playlist not found'
            });
        });

        test('should format content with playlist title and video headers', async () => {
            // Arrange
            const mockPlaylist = {
                title: 'My Playlist',
                items: [
                    { id: 'video1', title: 'First Video' },
                    { id: 'video2', title: 'Second Video' }
                ]
            };
            
            ytpl.mockResolvedValue(mockPlaylist);
            getSubtitles
                .mockResolvedValueOnce([{ text: 'First' }, { text: 'transcript' }])
                .mockResolvedValueOnce([{ text: 'Second' }, { text: 'transcript' }]);

            // Act
            const result = await service.generateTranscripts('https://youtube.com/playlist?list=test', progressCallback);

            // Assert
            expect(formatPlaylistTitle).toHaveBeenCalledWith('My Playlist');
            expect(formatVideoHeader).toHaveBeenCalledWith('First Video');
            expect(formatVideoHeader).toHaveBeenCalledWith('Second Video');
            expect(result.content).toContain('First transcript');
            expect(result.content).toContain('Second transcript');
        });
    });
});
