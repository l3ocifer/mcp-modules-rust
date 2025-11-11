# Remote MCP Server Access Setup

This guide explains how to set up remote access to your MCP server from other laptops/devices via Cloudflare tunnel.

## Overview

Your MCP server is now accessible remotely at `https://mcp.leopaska.xyz` through your existing Cloudflare tunnel infrastructure, providing the same 36 tools to all your devices.

## DNS Setup (Already Completed)

The following DNS record has been created:
```bash
cloudflared tunnel route dns 8a8129e7-f8c3-4cc4-8b1f-9995da97fff0 mcp.leopaska.xyz
```

## Cloudflare Tunnel Configuration

Added to `/home/l3o/git/homelab/services/cloudflare-tunnel/config.yml`:
```yaml
# MCP Modules Rust Server (API/Tools)
- hostname: mcp.leopaska.xyz
  service: http://localhost:80
  originRequest:
    httpHostHeader: mcp.leopaska.xyz
```

## Remote Laptop Setup

### 1. Clone Repository
```bash
git clone https://github.com/l3ocifer/mcp-modules-rust.git
cd mcp-modules-rust
chmod +x scripts/mcp-stdio-bridge-remote.js
```

### 2. Configure Cursor IDE
Create or update `~/.cursor/mcp.json`:
```json
{
  "mcpServers": {
    "devops-mcp-rust-remote": {
      "command": "node",
      "args": [
        "/absolute/path/to/mcp-modules-rust/scripts/mcp-stdio-bridge-remote.js"
      ],
      "env": {
        "MCP_SERVER_URL": "https://mcp.leopaska.xyz"
      }
    }
  }
}
```

**Important**: Replace `/absolute/path/to/` with the actual path where you cloned the repository.

### 3. Test Connection
```bash
cd mcp-modules-rust
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node scripts/mcp-stdio-bridge-remote.js
```

You should see a response with 36 tools.

## What to Expect

### Browser Access
- **URL**: `https://mcp.leopaska.xyz`
- **Authentication**: Authelia login (same as other homelab services)
- **Response**: `"MCP Modules Rust Server - Use POST for JSON-RPC requests"`

### Cursor IDE
- **Status**: Green dot with "36 tools enabled"
- **Tools**: All homelab, infrastructure, and development tools
- **Performance**: May have slight latency due to remote connection

## Security

- **Authentication**: Protected by Authelia (2FA recommended)
- **SSL**: Automatic via Cloudflare
- **Access Control**: Same security policies as other homelab services
- **Rate Limiting**: Applied via Traefik middleware

## Troubleshooting

### DNS Issues
```bash
# Check DNS resolution
nslookup mcp.leopaska.xyz 8.8.8.8

# Should return Cloudflare IPs:
# 172.67.194.68, 104.21.65.235
```

### Connection Issues
```bash
# Test direct access
curl https://mcp.leopaska.xyz/health

# Test via bridge
node scripts/mcp-stdio-bridge-remote.js
```

### Cursor Issues
1. Verify the absolute path in mcp.json
2. Restart Cursor after configuration changes
3. Check Cursor's MCP settings for connection status

## Benefits

- **Centralized**: One MCP server for all devices
- **Consistent**: Same tools and capabilities everywhere
- **Secure**: Protected by existing security infrastructure
- **Scalable**: Add new laptops without server changes
- **Maintainable**: Update tools once, available everywhere

## Alternative Local Setup

If you prefer local access on each machine, you can run the Docker container locally:
```bash
git clone https://github.com/l3ocifer/mcp-modules-rust.git
cd mcp-modules-rust
docker build -t mcp-modules-rust .
docker run -d -p 8890:8890 --name mcp-server mcp-modules-rust
```

Then use the local bridge configuration.
