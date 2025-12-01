#!/usr/bin/env node

/**
 * MCP Stdio Bridge for Cursor Integration
 * This script bridges stdio communication from Cursor to our HTTP MCP server
 */

const http = require('http');
const readline = require('readline');

// Use environment variable or default to localhost:8890
const MCP_SERVER_URL = process.env.MCP_SERVER_URL || 'http://localhost:8890';
const url = new URL(MCP_SERVER_URL);

// Create readline interface for stdio
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

// Function to send HTTP request to our MCP server
function sendToMCPServer(data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname || '/',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          if (res.statusCode !== 200) {
            reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
            return;
          }
          const response = JSON.parse(responseData);
          resolve(response);
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}, body: ${responseData.substring(0, 200)}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(new Error(`HTTP request failed: ${error.message}`));
    });

    req.write(postData);
    req.end();
  });
}

// Handle incoming lines from stdin (Cursor)
rl.on('line', async (line) => {
  let requestId = undefined;
  try {
    // Parse the JSON-RPC request from Cursor
    const request = JSON.parse(line.trim());
    requestId = request.id; // Preserve ID for error responses
    
    // Forward to our HTTP MCP server
    const response = await sendToMCPServer(request);
    
    // Ensure response has the same ID as request (if request had one)
    if (response && requestId !== undefined && requestId !== null) {
      response.id = requestId;
    }
    
    // Send response back to Cursor via stdout
    console.log(JSON.stringify(response));
  } catch (error) {
    // Send error response back to Cursor with proper ID (only if we have one)
    const errorResponse = {
      jsonrpc: "2.0",
      error: {
        code: -32603,
        message: `Bridge error: ${error.message}`
      }
    };
    
    // Only add id field if we have a valid ID (not null/undefined)
    if (requestId !== undefined && requestId !== null) {
      errorResponse.id = requestId;
    }
    
    console.log(JSON.stringify(errorResponse));
  }
});

// Handle process termination
process.on('SIGINT', () => {
  process.exit(0);
});

process.on('SIGTERM', () => {
  process.exit(0);
});

// Send initial message to stderr for debugging (won't interfere with JSON-RPC)
console.error('MCP stdio bridge started, connecting to', MCP_SERVER_URL);
