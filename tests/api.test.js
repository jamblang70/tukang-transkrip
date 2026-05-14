/**
 * API Integration Tests
 * Tests for the Express API endpoints
 */

const request = require('supertest');
const app = require('../server');

describe('POST /api/generate', () => {
  test('should reject empty playlist URL', async () => {
    const response = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: '' })
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_URL');
    expect(response.body.message).toBe('Playlist URL cannot be empty');
  });
  
  test('should reject whitespace-only playlist URL', async () => {
    const response = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: '   ' })
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_URL');
  });
  
  test('should reject invalid URL format', async () => {
    const response = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: 'not-a-url' })
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_URL');
    expect(response.body.message).toBe('Invalid URL format');
  });
  
  test('should reject non-YouTube URL', async () => {
    const response = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: 'https://example.com/playlist?list=123' })
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_URL');
    expect(response.body.message).toBe('URL must be from youtube.com');
  });
  
  test('should reject YouTube URL without playlist parameter', async () => {
    const response = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: 'https://www.youtube.com/watch?v=abc123' })
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_URL');
    expect(response.body.message).toBe('URL must contain a playlist parameter (list=...)');
  });
  
  test('should accept valid YouTube playlist URL and return session ID', async () => {
    const response = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: 'https://www.youtube.com/playlist?list=PLtest123' })
      .expect(200);
    
    expect(response.body.type).toBe('success');
    expect(response.body.sessionId).toBeDefined();
    expect(typeof response.body.sessionId).toBe('string');
    expect(response.body.sessionId.length).toBeGreaterThan(0);
  });
  
  test('should generate unique session IDs for different requests', async () => {
    const response1 = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: 'https://www.youtube.com/playlist?list=PLtest123' })
      .expect(200);
    
    const response2 = await request(app)
      .post('/api/generate')
      .send({ playlistUrl: 'https://www.youtube.com/playlist?list=PLtest456' })
      .expect(200);
    
    expect(response1.body.sessionId).not.toBe(response2.body.sessionId);
  });
});

describe('GET /api/download/:filename', () => {
  const fs = require('fs').promises;
  const path = require('path');
  
  // Helper to create a test file
  async function createTestFile(filename, content) {
    const filePath = path.join(__dirname, '..', 'temp', filename);
    await fs.writeFile(filePath, content, 'utf-8');
    return filePath;
  }
  
  // Helper to check if file exists
  async function fileExists(filename) {
    const filePath = path.join(__dirname, '..', 'temp', filename);
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
  
  test('should reject filename with directory traversal attempt', async () => {
    const response = await request(app)
      .get('/api/download/..%2F..%2Fetc%2Fpasswd')
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_FILENAME');
    expect(response.body.message).toBe('Invalid filename format');
  });
  
  test('should reject filename without .txt extension', async () => {
    const response = await request(app)
      .get('/api/download/test_file.pdf')
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_FILENAME');
  });
  
  test('should reject filename with special characters', async () => {
    const response = await request(app)
      .get('/api/download/test@file#.txt')
      .expect(400);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('INVALID_FILENAME');
  });
  
  test('should return 404 for non-existent file', async () => {
    const response = await request(app)
      .get('/api/download/nonexistent_file.txt')
      .expect(404);
    
    expect(response.body.type).toBe('error');
    expect(response.body.code).toBe('FILE_NOT_FOUND');
    expect(response.body.message).toBe('Transcript file not found');
  });
  
  test('should download existing file with correct headers', async () => {
    const filename = 'test_transcript_123.txt';
    const content = 'Test transcript content';
    
    await createTestFile(filename, content);
    
    const response = await request(app)
      .get(`/api/download/${filename}`)
      .expect(200);
    
    expect(response.headers['content-type']).toBe('text/plain; charset=utf-8');
    expect(response.headers['content-disposition']).toBe(`attachment; filename="${filename}"`);
    expect(response.text).toBe(content);
  });
  
  test('should delete file after successful download', async () => {
    const filename = 'test_transcript_456.txt';
    const content = 'Test transcript content for deletion';
    
    await createTestFile(filename, content);
    
    // Verify file exists before download
    expect(await fileExists(filename)).toBe(true);
    
    await request(app)
      .get(`/api/download/${filename}`)
      .expect(200);
    
    // Wait a bit for async deletion
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Verify file is deleted after download
    expect(await fileExists(filename)).toBe(false);
  });
  
  test('should handle UTF-8 content correctly', async () => {
    const filename = 'test_transcript_utf8.txt';
    const content = 'Test with UTF-8: 你好 مرحبا 🎉 café';
    
    await createTestFile(filename, content);
    
    const response = await request(app)
      .get(`/api/download/${filename}`)
      .expect(200);
    
    expect(response.text).toBe(content);
  });
});

describe('GET /api/progress/:sessionId', () => {
  test('should set correct SSE headers', async () => {
    const sessionId = 'test-session-123';
    
    // Create a promise that resolves when we get the response
    const response = await new Promise((resolve) => {
      const req = request(app)
        .get(`/api/progress/${sessionId}`)
        .buffer(false) // Don't buffer the response
        .parse((res, callback) => {
          // Parse function that immediately resolves with the response
          resolve(res);
          callback(null, res);
        });
      
      req.end();
    });
    
    expect(response.headers['content-type']).toBe('text/event-stream');
    expect(response.headers['cache-control']).toBe('no-cache');
    expect(response.headers['connection']).toBe('keep-alive');
    
    // Close the connection
    response.destroy();
  });
  
  test('should accept any session ID format', async () => {
    const sessionIds = [
      'test-session-123',
      'abc-def-ghi',
      '12345678-1234-1234-1234-123456789012'
    ];
    
    const responses = [];
    
    for (const sessionId of sessionIds) {
      const response = await new Promise((resolve) => {
        const req = request(app)
          .get(`/api/progress/${sessionId}`)
          .buffer(false)
          .parse((res, callback) => {
            resolve(res);
            callback(null, res);
          });
        
        req.end();
      });
      
      expect(response.statusCode).toBe(200);
      responses.push(response);
    }
    
    // Close all connections
    responses.forEach(res => res.destroy());
  });
});
