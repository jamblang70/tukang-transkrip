# Design Document: VPS Deployment

## Overview

This design document specifies the technical implementation for deploying the YouTube Playlist Transcript Web Application to a Virtual Private Server (VPS) running OpenCloudOS. The deployment establishes a production-ready infrastructure with automated process management, reverse proxy configuration, SSL/HTTPS encryption, and operational monitoring capabilities.

### Deployment Scope

The application is fully functional and requires no code modifications. This deployment focuses exclusively on infrastructure setup, configuration management, and operational procedures.

### Key Components

1. **DNS Configuration**: Subdomain A record pointing to VPS IP address
2. **Runtime Environment**: Node.js 18.x LTS with npm package manager
3. **Source Control**: Git for repository cloning and updates
4. **Process Management**: PM2 for application lifecycle and auto-restart
5. **Reverse Proxy**: Nginx for HTTP/HTTPS traffic routing and SSE support
6. **SSL/TLS**: Let's Encrypt certificates via Certbot with automatic renewal
7. **Security**: Firewall configuration, non-root execution, security headers
8. **Operations**: Logging, monitoring, backup procedures, update workflow

### Deployment Architecture

```mermaid
graph TB
    subgraph "External"
        User[User Browser]
        DNS[DNS Provider]
        LE[Let's Encrypt CA]
    end
    
    subgraph "VPS - OpenCloudOS"
        subgraph "Network Layer"
            FW[Firewalld<br/>Ports 80, 443]
        end
        
        subgraph "Web Server Layer"
            Nginx[Nginx Reverse Proxy<br/>Port 80/443]
        end
        
        subgraph "Application Layer"
            PM2[PM2 Process Manager]
            App[Node.js Application<br/>Port 3000]
        end
        
        subgraph "File System"
            Repo[Git Repository<br/>/opt/tukang-transkrip]
            Temp[Temp Directory<br/>./temp]
            Env[Environment File<br/>.env]
            Logs[Log Files]
        end
        
        subgraph "SSL/TLS"
            Cert[SSL Certificates<br/>/etc/letsencrypt]
            Certbot[Certbot<br/>Auto-renewal]
        end
    end
    
    User -->|HTTPS Request| DNS
    DNS -->|Resolves to VPS IP| FW
    FW -->|Allow 80/443| Nginx
    Nginx -->|Proxy to localhost:3000| PM2
    PM2 -->|Manages| App
    App -->|Reads| Env
    App -->|Writes| Temp
    App -->|Writes| Logs
    Nginx -->|Uses| Cert
    Certbot -->|Renews| Cert
    Certbot -->|HTTP-01 Challenge| LE
    PM2 -->|Reads| Repo
```

### Technology Stack

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Operating System | OpenCloudOS | Latest | RHEL-based Linux distribution |
| Package Manager | DNF | System default | Software installation |
| Runtime | Node.js | 18.x LTS | JavaScript execution environment |
| Process Manager | PM2 | Latest | Application lifecycle management |
| Web Server | Nginx | Latest | Reverse proxy and SSL termination |
| SSL Provider | Let's Encrypt | - | Free SSL/TLS certificates |
| SSL Tool | Certbot | Latest | Certificate acquisition and renewal |
| Firewall | firewalld | System default | Network access control |
| Version Control | Git | Latest | Repository cloning and updates |

## Architecture

### System Architecture

The deployment follows a layered architecture pattern:

1. **Network Layer**: Firewalld controls inbound traffic, allowing only HTTP (80) and HTTPS (443)
2. **Presentation Layer**: Nginx handles SSL termination, HTTP→HTTPS redirect, and reverse proxying
3. **Application Layer**: PM2 manages the Node.js application process with automatic restart
4. **Data Layer**: File system storage for application code, temporary files, logs, and configuration

### Request Flow

#### Standard HTTP/HTTPS Request Flow

```mermaid
sequenceDiagram
    participant User
    participant DNS
    participant Firewall
    participant Nginx
    participant PM2
    participant NodeApp
    
    User->>DNS: Resolve subdomain.example.com
    DNS-->>User: Return VPS IP address
    User->>Firewall: HTTPS Request (port 443)
    Firewall->>Nginx: Allow traffic
    
    alt HTTP Request (port 80)
        Nginx-->>User: 301 Redirect to HTTPS
        User->>Nginx: HTTPS Request (port 443)
    end
    
    Nginx->>Nginx: SSL Termination
    Nginx->>NodeApp: Proxy to localhost:3000
    NodeApp->>NodeApp: Process request
    NodeApp-->>Nginx: HTTP Response
    Nginx->>Nginx: Add security headers
    Nginx-->>User: HTTPS Response
```

#### Server-Sent Events (SSE) Flow

```mermaid
sequenceDiagram
    participant Browser
    participant Nginx
    participant NodeApp
    participant TranscriptService
    
    Browser->>NodeApp: POST /api/generate
    NodeApp->>NodeApp: Generate sessionId
    NodeApp-->>Browser: Return sessionId
    
    Browser->>Nginx: GET /api/progress/:sessionId (EventSource)
    Nginx->>NodeApp: Proxy SSE connection
    Note over Nginx: proxy_buffering off<br/>proxy_http_version 1.1<br/>Connection: keep-alive
    
    NodeApp->>Browser: SSE: Connection established
    
    loop Transcript Generation
        TranscriptService->>NodeApp: Progress update
        NodeApp->>Browser: SSE: Progress event
    end
    
    TranscriptService->>NodeApp: Generation complete
    NodeApp->>Browser: SSE: Complete event
    NodeApp->>NodeApp: Close SSE connection
    
    Browser->>NodeApp: GET /api/download/:filename
    NodeApp-->>Browser: Stream file
    NodeApp->>NodeApp: Delete temp file
```

### Security Architecture

```mermaid
graph TB
    subgraph "Security Layers"
        L1[Layer 1: Network<br/>Firewalld - Ports 80/443 only]
        L2[Layer 2: Transport<br/>TLS 1.2+ Encryption]
        L3[Layer 3: Application<br/>Nginx Security Headers]
        L4[Layer 4: Process<br/>Non-root User Execution]
        L5[Layer 5: File System<br/>Restricted Permissions]
    end
    
    L1 --> L2
    L2 --> L3
    L3 --> L4
    L4 --> L5
    
    style L1 fill:#ff6b6b
    style L2 fill:#ffa500
    style L3 fill:#ffd700
    style L4 fill:#90ee90
    style L5 fill:#87ceeb
```

## Components and Interfaces

### 1. DNS Configuration Component

**Purpose**: Map human-readable subdomain to VPS IP address

**Configuration**:
- **Record Type**: A record
- **Host**: Subdomain (e.g., `app` for `app.example.com`)
- **Value**: VPS public IP address
- **TTL**: 3600 seconds (1 hour) for production stability

**Verification Commands**:
```bash
# Check DNS resolution
dig subdomain.example.com +short

# Alternative verification
nslookup subdomain.example.com

# Check DNS propagation globally
# Use online tools like whatsmydns.net
```

**Interface**: DNS provider web interface or API

### 2. Node.js Runtime Component

**Purpose**: Execute JavaScript application code

**Installation Method**: NodeSource repository (recommended for latest LTS)

**Installation Commands**:
```bash
# Add NodeSource repository for Node.js 18.x LTS
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -

# Install Node.js and npm
sudo dnf install -y nodejs

# Verify installation
node --version  # Should show v18.x.x
npm --version   # Should show 9.x.x or higher
```

**Alternative Method**: DNF default repository (may have older version)
```bash
sudo dnf install -y nodejs npm
```

**Interface**: Command-line execution environment

### 3. Git Version Control Component

**Purpose**: Clone and update application repository

**Installation Commands**:
```bash
# Install Git
sudo dnf install -y git

# Verify installation
git --version

# Configure Git (required for some operations)
git config --global user.name "System Administrator"
git config --global user.email "admin@example.com"
```

**Interface**: Command-line tool for repository operations

### 4. Application Repository Component

**Purpose**: Store and manage application source code

**Directory Structure**:
```
/opt/tukang-transkrip/          # Application root (recommended location)
├── .env                         # Environment configuration (create manually)
├── .gitignore                   # Git ignore rules
├── package.json                 # Dependencies and scripts
├── package-lock.json            # Locked dependency versions
├── server.js                    # Express server entry point
├── node_modules/                # Installed dependencies
├── public/                      # Static files (HTML, CSS, JS)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── services/                    # Business logic
│   ├── transcriptService.js
│   └── sseManager.js
├── utils/                       # Utility functions
│   ├── validation.js
│   └── formatting.js
├── temp/                        # Temporary transcript files
└── tests/                       # Test files
```

**Setup Commands**:
```bash
# Create application directory
sudo mkdir -p /opt/tukang-transkrip

# Clone repository
cd /opt
sudo git clone <repository-url> tukang-transkrip

# Set ownership to application user
sudo chown -R appuser:appuser /opt/tukang-transkrip

# Navigate to application directory
cd /opt/tukang-transkrip

# Install dependencies
npm install
```

**Interface**: File system directory with Git repository

### 5. Environment Configuration Component

**Purpose**: Store application configuration and secrets

**File Location**: `/opt/tukang-transkrip/.env`

**Configuration Template**:
```bash
# Server Configuration
PORT=3000

# Temporary file storage directory
TEMP_DIR=./temp

# Rate limiting configuration
RATE_LIMIT_MAX=10
```

**Setup Commands**:
```bash
# Create .env file
cat > /opt/tukang-transkrip/.env << 'EOF'
PORT=3000
TEMP_DIR=./temp
RATE_LIMIT_MAX=10
EOF

# Set restrictive permissions (owner read/write only)
chmod 600 /opt/tukang-transkrip/.env

# Verify permissions
ls -l /opt/tukang-transkrip/.env
# Should show: -rw------- 1 appuser appuser
```

**Security Requirements**:
- File permissions: `600` (owner read/write only)
- Owner: Application process user
- No sensitive credentials (application doesn't require API keys)

**Interface**: Environment variable file loaded by dotenv

### 6. PM2 Process Manager Component

**Purpose**: Manage Node.js application lifecycle with automatic restart

**Installation Commands**:
```bash
# Install PM2 globally
sudo npm install -g pm2

# Verify installation
pm2 --version
```

**Process Configuration**:
```bash
# Start application with PM2
cd /opt/tukang-transkrip
pm2 start server.js --name tukang-transkrip

# Save PM2 process list
pm2 save

# Generate startup script
pm2 startup systemd

# Execute the generated command (PM2 will display it)
# Example: sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u appuser --hp /home/appuser
```

**PM2 Commands**:
```bash
# View process status
pm2 list
pm2 status

# View logs
pm2 logs tukang-transkrip
pm2 logs tukang-transkrip --lines 100

# Restart application
pm2 restart tukang-transkrip

# Stop application
pm2 stop tukang-transkrip

# Delete process from PM2
pm2 delete tukang-transkrip

# Monitor resources
pm2 monit
```

**Auto-Restart Behavior**:
- Automatic restart on crash
- Automatic restart on system reboot
- Restart count tracking
- Uptime monitoring

**Interface**: Command-line process manager with systemd integration

### 7. Nginx Reverse Proxy Component

**Purpose**: Route HTTP/HTTPS traffic to Node.js application with SSL termination

**Installation Commands**:
```bash
# Install Nginx
sudo dnf install -y nginx

# Enable Nginx to start on boot
sudo systemctl enable nginx

# Start Nginx service
sudo systemctl start nginx

# Verify Nginx is running
sudo systemctl status nginx
```

**Configuration File Location**: `/etc/nginx/conf.d/tukang-transkrip.conf`

**Initial HTTP Configuration** (before SSL):
```nginx
server {
    listen 80;
    listen [::]:80;
    server_name subdomain.example.com;

    # Hide Nginx version
    server_tokens off;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Client body size limit (10MB for playlist processing)
    client_max_body_size 10M;

    # Proxy settings for Node.js application
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        # Proxy headers
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Connection upgrade for WebSocket/SSE
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Special configuration for SSE endpoint
    location /api/progress/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        # Disable buffering for SSE
        proxy_buffering off;
        proxy_cache off;
        
        # SSE-specific headers
        proxy_set_header Connection '';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Long timeout for SSE connections
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        
        # Chunked transfer encoding
        chunked_transfer_encoding on;
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml+rss;
}
```

**Final HTTPS Configuration** (after Certbot):
```nginx
# HTTP server - redirect to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name subdomain.example.com;

    # Allow Let's Encrypt verification
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    # Redirect all other traffic to HTTPS
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# HTTPS server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name subdomain.example.com;

    # SSL certificate (managed by Certbot)
    ssl_certificate /etc/letsencrypt/live/subdomain.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/subdomain.example.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Hide Nginx version
    server_tokens off;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Client body size limit
    client_max_body_size 10M;

    # Proxy settings for Node.js application
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # SSE endpoint configuration
    location /api/progress/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        proxy_buffering off;
        proxy_cache off;
        
        proxy_set_header Connection '';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        
        chunked_transfer_encoding on;
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml+rss;
}
```

**Configuration Management Commands**:
```bash
# Create configuration file
sudo nano /etc/nginx/conf.d/tukang-transkrip.conf

# Test configuration syntax
sudo nginx -t

# Reload Nginx (apply changes without downtime)
sudo systemctl reload nginx

# Restart Nginx (full restart)
sudo systemctl restart nginx

# View Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

**Interface**: HTTP/HTTPS reverse proxy with configuration files

### 8. Firewall Component

**Purpose**: Control network access to VPS

**Firewall Service**: firewalld (default on OpenCloudOS)

**Configuration Commands**:
```bash
# Check firewall status
sudo systemctl status firewalld

# Start firewall if not running
sudo systemctl start firewalld
sudo systemctl enable firewalld

# Check current rules
sudo firewall-cmd --list-all

# Open HTTP port (80)
sudo firewall-cmd --permanent --add-service=http

# Open HTTPS port (443)
sudo firewall-cmd --permanent --add-service=https

# Reload firewall to apply changes
sudo firewall-cmd --reload

# Verify ports are open
sudo firewall-cmd --list-services
sudo firewall-cmd --list-ports
```

**Security Considerations**:
- Only ports 80 and 443 should be publicly accessible
- SSH port (22) should be restricted to specific IP addresses if possible
- Application port (3000) should NOT be exposed publicly

**Interface**: firewalld service with command-line management

### 9. SSL/TLS Certificate Component

**Purpose**: Provide HTTPS encryption for secure communication

**Certificate Authority**: Let's Encrypt (free, automated, trusted)

**Certbot Installation**:
```bash
# Install Certbot and Nginx plugin
sudo dnf install -y certbot python3-certbot-nginx

# Verify installation
certbot --version
```

**Certificate Acquisition**:
```bash
# Obtain and install SSL certificate
sudo certbot --nginx -d subdomain.example.com

# Follow prompts:
# 1. Enter email address for expiration notifications
# 2. Agree to Terms of Service
# 3. Choose whether to redirect HTTP to HTTPS (recommended: yes)
```

**Certificate Verification**:
```bash
# Check certificate details
sudo certbot certificates

# Test certificate renewal (dry run)
sudo certbot renew --dry-run

# Check certificate expiration
echo | openssl s_client -servername subdomain.example.com -connect subdomain.example.com:443 2>/dev/null | openssl x509 -noout -dates
```

**Automatic Renewal**:
- Certbot installs a systemd timer: `certbot-renew.timer`
- Runs twice daily to check for expiring certificates
- Automatically renews certificates within 30 days of expiration
- Automatically reloads Nginx after successful renewal

**Renewal Timer Management**:
```bash
# Check renewal timer status
sudo systemctl status certbot-renew.timer

# View renewal timer schedule
sudo systemctl list-timers certbot-renew.timer

# Manually trigger renewal check
sudo certbot renew
```

**Certificate Files**:
- Certificate: `/etc/letsencrypt/live/subdomain.example.com/fullchain.pem`
- Private Key: `/etc/letsencrypt/live/subdomain.example.com/privkey.pem`
- Chain: `/etc/letsencrypt/live/subdomain.example.com/chain.pem`
- Certificate Only: `/etc/letsencrypt/live/subdomain.example.com/cert.pem`

**Interface**: Certbot command-line tool with Nginx integration

### 10. Logging Component

**Purpose**: Record application and server events for monitoring and troubleshooting

**Log Types and Locations**:

| Log Type | Location | Purpose |
|----------|----------|---------|
| Application stdout/stderr | `~/.pm2/logs/` | Application console output |
| PM2 logs | `~/.pm2/logs/tukang-transkrip-out.log` | Application standard output |
| PM2 error logs | `~/.pm2/logs/tukang-transkrip-error.log` | Application errors |
| Nginx access logs | `/var/log/nginx/access.log` | HTTP request logs |
| Nginx error logs | `/var/log/nginx/error.log` | Nginx errors |
| System logs | `/var/log/messages` | System-level events |

**Log Access Commands**:
```bash
# View PM2 logs (real-time)
pm2 logs tukang-transkrip

# View PM2 logs (last 100 lines)
pm2 logs tukang-transkrip --lines 100

# View PM2 logs (specific log file)
tail -f ~/.pm2/logs/tukang-transkrip-out.log
tail -f ~/.pm2/logs/tukang-transkrip-error.log

# View Nginx access logs
sudo tail -f /var/log/nginx/access.log

# View Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Search logs for specific patterns
grep "error" ~/.pm2/logs/tukang-transkrip-error.log
grep "POST /api/generate" /var/log/nginx/access.log
```

**Log Rotation Configuration**:

PM2 log rotation (using pm2-logrotate module):
```bash
# Install PM2 log rotation module
pm2 install pm2-logrotate

# Configure log rotation
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
pm2 set pm2-logrotate:compress true
```

Nginx log rotation (managed by logrotate):
- Configuration file: `/etc/logrotate.d/nginx`
- Default rotation: daily
- Retention: 14 days
- Compression: enabled

**Interface**: File system log files with rotation management

## Data Models

### 1. DNS Record Model

```yaml
Type: A
Host: subdomain
Domain: example.com
Value: <VPS_IP_ADDRESS>
TTL: 3600
```

### 2. Environment Configuration Model

```bash
# Required variables
PORT=3000                    # Application listen port
TEMP_DIR=./temp             # Temporary file directory
RATE_LIMIT_MAX=10           # Rate limiting threshold
```

### 3. PM2 Process Model

```json
{
  "name": "tukang-transkrip",
  "script": "server.js",
  "cwd": "/opt/tukang-transkrip",
  "instances": 1,
  "exec_mode": "fork",
  "autorestart": true,
  "watch": false,
  "max_memory_restart": "500M",
  "env": {
    "NODE_ENV": "production"
  }
}
```

### 4. Nginx Server Block Model

```nginx
server {
    listen: [80, 443]
    server_name: "subdomain.example.com"
    ssl_certificate: "/etc/letsencrypt/live/subdomain.example.com/fullchain.pem"
    ssl_certificate_key: "/etc/letsencrypt/live/subdomain.example.com/privkey.pem"
    
    locations: [
        {
            path: "/"
            proxy_pass: "http://localhost:3000"
            proxy_buffering: true
        },
        {
            path: "/api/progress/"
            proxy_pass: "http://localhost:3000"
            proxy_buffering: false
        }
    ]
}
```

### 5. SSL Certificate Model

```yaml
Domain: subdomain.example.com
Issuer: Let's Encrypt
Validity: 90 days
Renewal: Automatic (30 days before expiration)
Files:
  - fullchain.pem: Complete certificate chain
  - privkey.pem: Private key
  - cert.pem: Certificate only
  - chain.pem: Intermediate certificates
```

### 6. Firewall Rule Model

```yaml
Services:
  - http:
      port: 80
      protocol: tcp
      state: enabled
  - https:
      port: 443
      protocol: tcp
      state: enabled
  - ssh:
      port: 22
      protocol: tcp
      state: enabled
      source: <restricted_ip_range>  # Optional
```

### 7. Application Directory Model

```
/opt/tukang-transkrip/
├── .env                    # 600 permissions, appuser:appuser
├── .git/                   # Git repository metadata
├── node_modules/           # 755 permissions, appuser:appuser
├── package.json            # 644 permissions, appuser:appuser
├── server.js               # 644 permissions, appuser:appuser
├── public/                 # 755 permissions, appuser:appuser
├── services/               # 755 permissions, appuser:appuser
├── utils/                  # 755 permissions, appuser:appuser
├── temp/                   # 755 permissions, appuser:appuser (writable)
└── tests/                  # 755 permissions, appuser:appuser
```

## Error Handling

### 1. DNS Resolution Errors

**Error Scenarios**:
- DNS record not created
- DNS propagation incomplete
- Incorrect IP address in A record
- TTL too low causing frequent lookups

**Detection**:
```bash
# Test DNS resolution
dig subdomain.example.com +short

# Expected output: VPS IP address
# Error output: Empty or incorrect IP
```

**Resolution**:
1. Verify A record exists in DNS provider
2. Confirm IP address matches VPS public IP
3. Wait for DNS propagation (up to 48 hours, typically 1-4 hours)
4. Use DNS propagation checker tools
5. Clear local DNS cache: `sudo systemd-resolve --flush-caches`

### 2. Node.js Installation Errors

**Error Scenarios**:
- Repository not found
- Version mismatch
- Permission denied during installation
- Conflicting existing installation

**Detection**:
```bash
node --version  # Should show v18.x.x
npm --version   # Should show 9.x.x+
```

**Resolution**:
1. Remove existing Node.js: `sudo dnf remove nodejs npm`
2. Clear DNF cache: `sudo dnf clean all`
3. Re-add NodeSource repository
4. Reinstall Node.js: `sudo dnf install -y nodejs`
5. Verify installation with version commands

### 3. Git Clone Errors

**Error Scenarios**:
- Repository not found (404)
- Authentication required
- Network connectivity issues
- Insufficient disk space

**Detection**:
```bash
git clone <repository-url>
# Error: fatal: repository not found
# Error: fatal: could not read Username
```

**Resolution**:
1. Verify repository URL is correct
2. Check repository visibility (public vs private)
3. For private repos, configure SSH keys or personal access tokens
4. Test network connectivity: `ping github.com`
5. Check disk space: `df -h`

### 4. npm Install Errors

**Error Scenarios**:
- Network timeout
- Package not found
- Permission denied
- Disk space exhausted
- Incompatible Node.js version

**Detection**:
```bash
npm install
# Error: EACCES: permission denied
# Error: ENOSPC: no space left on device
# Error: network timeout
```

**Resolution**:
1. Check Node.js version compatibility: `node --version`
2. Clear npm cache: `npm cache clean --force`
3. Check disk space: `df -h`
4. Verify network connectivity
5. Run with correct user permissions (not root)
6. Delete node_modules and package-lock.json, retry

### 5. PM2 Process Errors

**Error Scenarios**:
- Application fails to start
- Port already in use
- Environment variables not loaded
- Application crashes immediately
- PM2 not starting on reboot

**Detection**:
```bash
pm2 list
# Status: errored or stopped

pm2 logs tukang-transkrip --lines 50
# Check for error messages
```

**Resolution**:
1. Check application logs: `pm2 logs tukang-transkrip`
2. Verify port 3000 is available: `sudo lsof -i :3000`
3. Check .env file exists and has correct permissions
4. Verify Node.js can run application: `node server.js`
5. Restart PM2: `pm2 restart tukang-transkrip`
6. For startup issues: `pm2 unstartup` then `pm2 startup` again

### 6. Nginx Configuration Errors

**Error Scenarios**:
- Syntax errors in configuration
- Port conflict
- SSL certificate not found
- Proxy connection refused
- SSE not working

**Detection**:
```bash
sudo nginx -t
# Error: nginx: configuration file /etc/nginx/nginx.conf test failed

sudo systemctl status nginx
# Error: failed to start nginx

curl -I http://localhost
# Error: Connection refused
```

**Resolution**:
1. Test configuration: `sudo nginx -t`
2. Check Nginx error log: `sudo tail -f /var/log/nginx/error.log`
3. Verify Node.js application is running: `pm2 list`
4. Check port 3000 is listening: `sudo netstat -tlnp | grep 3000`
5. Verify SSL certificate paths exist
6. For SSE issues, confirm `proxy_buffering off` in SSE location block
7. Reload Nginx: `sudo systemctl reload nginx`

### 7. Firewall Blocking Traffic

**Error Scenarios**:
- Ports 80/443 not open
- Firewall service not running
- Rules not persisted after reboot

**Detection**:
```bash
sudo firewall-cmd --list-all
# Check if http and https services are listed

curl -I http://<VPS_IP>
# Error: Connection timed out (firewall blocking)
```

**Resolution**:
1. Start firewall: `sudo systemctl start firewalld`
2. Add services: `sudo firewall-cmd --permanent --add-service=http`
3. Add services: `sudo firewall-cmd --permanent --add-service=https`
4. Reload firewall: `sudo firewall-cmd --reload`
5. Verify rules: `sudo firewall-cmd --list-services`
6. Test from external network

### 8. SSL Certificate Errors

**Error Scenarios**:
- Domain verification failed
- Port 80 not accessible for HTTP-01 challenge
- Certificate not renewed
- Certificate expired
- Nginx not reloaded after renewal

**Detection**:
```bash
sudo certbot certificates
# Check expiration dates

curl -I https://subdomain.example.com
# Error: SSL certificate problem

sudo certbot renew --dry-run
# Test renewal process
```

**Resolution**:
1. Verify DNS points to VPS: `dig subdomain.example.com`
2. Ensure port 80 is open and Nginx is running
3. Check Certbot logs: `sudo tail -f /var/log/letsencrypt/letsencrypt.log`
4. Manually renew: `sudo certbot renew --force-renewal`
5. Reload Nginx: `sudo systemctl reload nginx`
6. Verify renewal timer: `sudo systemctl status certbot-renew.timer`

### 9. Application Runtime Errors

**Error Scenarios**:
- Temp directory not writable
- Environment variables missing
- YouTube API rate limiting
- Memory exhaustion
- Unhandled exceptions

**Detection**:
```bash
pm2 logs tukang-transkrip --lines 100
# Check for application errors

pm2 monit
# Check memory usage
```

**Resolution**:
1. Verify temp directory permissions: `ls -ld /opt/tukang-transkrip/temp`
2. Set permissions: `chmod 755 /opt/tukang-transkrip/temp`
3. Check .env file: `cat /opt/tukang-transkrip/.env`
4. Monitor memory: `pm2 monit`
5. Restart application: `pm2 restart tukang-transkrip`
6. Review application code for bugs
7. Check YouTube API status

### 10. Disk Space Errors

**Error Scenarios**:
- Logs filling disk
- Temp files not cleaned up
- node_modules too large
- Certificate renewal fails due to space

**Detection**:
```bash
df -h
# Check disk usage

du -sh /opt/tukang-transkrip/*
# Check application directory size

du -sh ~/.pm2/logs/*
# Check PM2 log sizes
```

**Resolution**:
1. Clean PM2 logs: `pm2 flush`
2. Clean temp files: `rm -f /opt/tukang-transkrip/temp/*`
3. Clean old logs: `sudo journalctl --vacuum-time=7d`
4. Configure log rotation (see Logging Component)
5. Remove unused packages: `sudo dnf autoremove`
6. Clear package cache: `sudo dnf clean all`

### Error Handling Strategy

```mermaid
graph TD
    A[Error Detected] --> B{Error Type?}
    
    B -->|Network| C[Check DNS, Firewall, Connectivity]
    B -->|Configuration| D[Validate Config Files]
    B -->|Process| E[Check PM2, Node.js]
    B -->|SSL| F[Check Certbot, Certificates]
    B -->|Application| G[Check Logs, Code]
    
    C --> H[Apply Fix]
    D --> H
    E --> H
    F --> H
    G --> H
    
    H --> I[Test Fix]
    I --> J{Fixed?}
    
    J -->|Yes| K[Document Solution]
    J -->|No| L[Escalate or Research]
    
    L --> H
```

## Testing Strategy

### Overview

This deployment involves infrastructure configuration and system administration tasks rather than application code development. Therefore, **Property-Based Testing (PBT) is NOT applicable** to this feature. Infrastructure as Code (IaC) and deployment configurations are best validated through:

1. **Manual Verification Tests**: Step-by-step validation of each deployment component
2. **Integration Tests**: End-to-end testing of the complete deployment
3. **Smoke Tests**: Quick checks to verify system health
4. **Monitoring**: Ongoing validation of production behavior

### Why PBT Does Not Apply

Property-based testing is designed for testing code logic with universal properties across many generated inputs. This deployment spec involves:

- **Declarative configuration** (Nginx config, firewall rules, DNS records) - not functions with inputs/outputs
- **One-time setup operations** (installing packages, creating directories) - not repeatable with varying inputs
- **External service integration** (Let's Encrypt, DNS providers) - behavior doesn't vary meaningfully with input
- **Infrastructure state** (services running, ports open) - binary checks, not property validation

**Appropriate testing approaches**:
- **Configuration validation**: Syntax checks (`nginx -t`, `firewall-cmd --check-config`)
- **Smoke tests**: Single execution checks (service status, port accessibility)
- **Integration tests**: End-to-end workflow validation with 1-3 representative scenarios
- **Manual verification**: Human-validated deployment steps

### Testing Phases

#### Phase 1: Pre-Deployment Validation

**Objective**: Verify prerequisites before starting deployment

**Tests**:

1. **VPS Accessibility Test**
   ```bash
   # Test SSH connection
   ssh user@<VPS_IP>
   
   # Expected: Successful login
   # Validates: Requirement 1 (DNS), Network connectivity
   ```

2. **DNS Resolution Test**
   ```bash
   # Test DNS propagation
   dig subdomain.example.com +short
   
   # Expected: Returns VPS IP address
   # Validates: Requirement 1 (DNS Configuration)
   ```

3. **System Resources Test**
   ```bash
   # Check available resources
   free -h          # Memory
   df -h            # Disk space
   nproc            # CPU cores
   
   # Expected: Minimum 1GB RAM, 10GB disk, 1 CPU core
   # Validates: Requirement 30 (System Resources)
   ```

4. **Operating System Test**
   ```bash
   # Verify OS version
   cat /etc/os-release
   
   # Expected: OpenCloudOS or RHEL-based distribution
   # Validates: System compatibility
   ```

#### Phase 2: Component Installation Validation

**Objective**: Verify each component installs correctly

**Tests**:

1. **Node.js Installation Test**
   ```bash
   # Verify Node.js version
   node --version
   npm --version
   
   # Expected: Node.js v18.x.x, npm 9.x.x+
   # Validates: Requirement 2 (Node.js Installation)
   ```

2. **Git Installation Test**
   ```bash
   # Verify Git version
   git --version
   
   # Expected: Git version 2.x.x
   # Validates: Requirement 3 (Git Installation)
   ```

3. **PM2 Installation Test**
   ```bash
   # Verify PM2 version
   pm2 --version
   
   # Expected: PM2 version 5.x.x
   # Validates: Requirement 8 (PM2 Installation)
   ```

4. **Nginx Installation Test**
   ```bash
   # Verify Nginx version and status
   nginx -v
   sudo systemctl status nginx
   
   # Expected: Nginx version 1.x.x, active (running)
   # Validates: Requirement 11 (Nginx Installation)
   ```

5. **Certbot Installation Test**
   ```bash
   # Verify Certbot version
   certbot --version
   
   # Expected: Certbot version 1.x.x or 2.x.x
   # Validates: Requirement 15 (Certbot Installation)
   ```

#### Phase 3: Configuration Validation

**Objective**: Verify configurations are correct and functional

**Tests**:

1. **Application Repository Test**
   ```bash
   # Verify repository cloned successfully
   ls -la /opt/tukang-transkrip/
   
   # Expected: All application files present
   # Validates: Requirement 4 (Repository Setup)
   ```

2. **Dependencies Installation Test**
   ```bash
   # Verify node_modules exists
   ls -d /opt/tukang-transkrip/node_modules
   
   # Verify key dependencies
   npm list express dotenv uuid
   
   # Expected: All dependencies installed
   # Validates: Requirement 5 (Dependencies Installation)
   ```

3. **Environment Configuration Test**
   ```bash
   # Verify .env file exists and has correct permissions
   ls -l /opt/tukang-transkrip/.env
   
   # Expected: -rw------- (600 permissions)
   # Validates: Requirement 6 (Environment Configuration)
   ```

4. **Directory Permissions Test**
   ```bash
   # Verify temp directory permissions
   ls -ld /opt/tukang-transkrip/temp
   
   # Test write access
   touch /opt/tukang-transkrip/temp/test.txt
   rm /opt/tukang-transkrip/temp/test.txt
   
   # Expected: Write operation succeeds
   # Validates: Requirement 7 (Directory Permissions)
   ```

5. **Nginx Configuration Syntax Test**
   ```bash
   # Test Nginx configuration
   sudo nginx -t
   
   # Expected: syntax is ok, test is successful
   # Validates: Requirement 12 (Nginx Configuration)
   ```

6. **Firewall Configuration Test**
   ```bash
   # Verify firewall rules
   sudo firewall-cmd --list-services
   
   # Expected: http and https in the list
   # Validates: Requirement 14 (Firewall Configuration)
   ```

#### Phase 4: Service Functionality Tests

**Objective**: Verify services are running and functional

**Tests**:

1. **PM2 Process Test**
   ```bash
   # Verify application is running
   pm2 list
   
   # Expected: tukang-transkrip status: online
   # Validates: Requirement 8 (PM2 Configuration)
   ```

2. **PM2 Auto-Start Test**
   ```bash
   # Verify PM2 startup configuration
   sudo systemctl status pm2-<user>
   
   # Expected: active (running), enabled
   # Validates: Requirement 9 (PM2 Auto-Start)
   ```

3. **Application Port Test**
   ```bash
   # Verify application is listening on port 3000
   sudo netstat -tlnp | grep 3000
   
   # Alternative
   curl -I http://localhost:3000
   
   # Expected: Port 3000 listening, HTTP 200 response
   # Validates: Application running correctly
   ```

4. **Nginx Proxy Test**
   ```bash
   # Test Nginx proxying to application
   curl -I http://localhost
   
   # Expected: HTTP 200 response from application
   # Validates: Requirement 12 (Nginx Reverse Proxy)
   ```

5. **SSL Certificate Test**
   ```bash
   # Verify SSL certificate
   sudo certbot certificates
   
   # Test HTTPS connection
   curl -I https://subdomain.example.com
   
   # Expected: Valid certificate, HTTP 200 response
   # Validates: Requirement 16, 17 (SSL Configuration)
   ```

6. **HTTP to HTTPS Redirect Test**
   ```bash
   # Test redirect
   curl -I http://subdomain.example.com
   
   # Expected: HTTP 301 redirect to https://
   # Validates: Requirement 18 (HTTP to HTTPS Redirect)
   ```

7. **Certificate Renewal Test**
   ```bash
   # Test renewal process (dry run)
   sudo certbot renew --dry-run
   
   # Verify renewal timer
   sudo systemctl status certbot-renew.timer
   
   # Expected: Dry run successful, timer active
   # Validates: Requirement 19 (Automatic Renewal)
   ```

#### Phase 5: Application Functionality Tests

**Objective**: Verify application works correctly in production

**Tests**:

1. **Web Interface Access Test**
   - Open browser
   - Navigate to `https://subdomain.example.com`
   - Expected: Application interface loads without errors
   - Validates: Requirement 20 (Application Health)

2. **SSL Certificate Browser Test**
   - Click padlock icon in browser
   - View certificate details
   - Expected: Valid certificate, issued by Let's Encrypt
   - Validates: Requirement 20 (SSL Verification)

3. **Transcript Generation Test**
   - Enter sample YouTube playlist URL
   - Click "Generate Transcripts"
   - Monitor progress updates
   - Download generated file
   - Expected: Complete workflow succeeds
   - Validates: Requirement 20 (Application Functionality)

4. **Server-Sent Events Test**
   - Open browser developer tools (Network tab)
   - Start transcript generation
   - Observe `/api/progress/:sessionId` connection
   - Expected: SSE connection stays open, events received
   - Validates: Requirement 13 (SSE Support)

5. **File Download Test**
   - Complete transcript generation
   - Click download button
   - Expected: File downloads successfully
   - Validates: Application download functionality

#### Phase 6: Operational Tests

**Objective**: Verify operational procedures work correctly

**Tests**:

1. **Log Access Test**
   ```bash
   # View application logs
   pm2 logs tukang-transkrip --lines 20
   
   # View Nginx logs
   sudo tail -20 /var/log/nginx/access.log
   sudo tail -20 /var/log/nginx/error.log
   
   # Expected: Logs accessible and readable
   # Validates: Requirement 21 (Log Management)
   ```

2. **PM2 Restart Test**
   ```bash
   # Restart application
   pm2 restart tukang-transkrip
   
   # Verify application comes back online
   pm2 list
   curl -I http://localhost:3000
   
   # Expected: Application restarts successfully
   # Validates: Requirement 10 (Process Monitoring)
   ```

3. **System Reboot Test**
   ```bash
   # Reboot VPS
   sudo reboot
   
   # After reboot, verify services
   sudo systemctl status nginx
   pm2 list
   curl -I https://subdomain.example.com
   
   # Expected: All services start automatically
   # Validates: Requirement 9 (Auto-Start)
   ```

4. **Application Update Test**
   ```bash
   # Pull latest code
   cd /opt/tukang-transkrip
   git pull origin main
   
   # Install new dependencies (if any)
   npm install
   
   # Restart application
   pm2 restart tukang-transkrip
   
   # Verify application works
   curl -I http://localhost:3000
   
   # Expected: Update completes successfully
   # Validates: Requirement 25 (Update Process)
   ```

5. **Log Rotation Test**
   ```bash
   # Check PM2 log rotation configuration
   pm2 conf pm2-logrotate
   
   # Check Nginx log rotation
   cat /etc/logrotate.d/nginx
   
   # Expected: Log rotation configured
   # Validates: Requirement 22 (Log Rotation)
   ```

#### Phase 7: Security Tests

**Objective**: Verify security configurations are in place

**Tests**:

1. **Security Headers Test**
   ```bash
   # Check security headers
   curl -I https://subdomain.example.com
   
   # Expected headers:
   # X-Frame-Options: SAMEORIGIN
   # X-Content-Type-Options: nosniff
   # X-XSS-Protection: 1; mode=block
   # Strict-Transport-Security: max-age=31536000
   
   # Validates: Requirement 23 (Security Headers)
   ```

2. **File Permissions Test**
   ```bash
   # Check .env permissions
   ls -l /opt/tukang-transkrip/.env
   
   # Expected: -rw------- (600)
   # Validates: Requirement 23 (File Permissions)
   ```

3. **Process User Test**
   ```bash
   # Check application process user
   ps aux | grep node
   
   # Expected: Running as non-root user
   # Validates: Requirement 23 (Non-root Execution)
   ```

4. **Port Exposure Test**
   ```bash
   # Check which ports are publicly accessible
   sudo nmap -p- <VPS_IP>
   
   # Expected: Only 22 (SSH), 80 (HTTP), 443 (HTTPS) open
   # Port 3000 should NOT be accessible externally
   # Validates: Security best practices
   ```

5. **SSL/TLS Configuration Test**
   ```bash
   # Test SSL configuration
   openssl s_client -connect subdomain.example.com:443 -tls1_2
   
   # Use online tools: SSL Labs SSL Test
   # Expected: A or A+ rating
   # Validates: Requirement 17 (HTTPS Configuration)
   ```

#### Phase 8: Performance Tests

**Objective**: Verify performance optimizations are working

**Tests**:

1. **Gzip Compression Test**
   ```bash
   # Test gzip compression
   curl -H "Accept-Encoding: gzip" -I https://subdomain.example.com
   
   # Expected: Content-Encoding: gzip header present
   # Validates: Requirement 28 (Performance Optimization)
   ```

2. **Static File Serving Test**
   ```bash
   # Test static file response time
   curl -w "@curl-format.txt" -o /dev/null -s https://subdomain.example.com/styles.css
   
   # Expected: Fast response time (<100ms)
   # Validates: Requirement 28 (Static File Optimization)
   ```

3. **Resource Usage Test**
   ```bash
   # Monitor resource usage
   pm2 monit
   
   # Check system resources
   top
   free -h
   
   # Expected: Memory usage <500MB, CPU usage reasonable
   # Validates: Requirement 30 (Resource Requirements)
   ```

### Test Execution Checklist

Use this checklist during deployment to ensure all tests are performed:

```markdown
## Pre-Deployment
- [ ] VPS SSH access verified
- [ ] DNS resolution confirmed
- [ ] System resources adequate
- [ ] OS compatibility verified

## Installation
- [ ] Node.js 18.x installed and verified
- [ ] Git installed and configured
- [ ] PM2 installed globally
- [ ] Nginx installed and enabled
- [ ] Certbot installed with Nginx plugin

## Configuration
- [ ] Repository cloned successfully
- [ ] Dependencies installed (node_modules present)
- [ ] .env file created with correct permissions (600)
- [ ] temp directory writable
- [ ] Nginx configuration syntax valid
- [ ] Firewall rules configured (ports 80, 443 open)

## Services
- [ ] PM2 process running (status: online)
- [ ] PM2 auto-start configured
- [ ] Application listening on port 3000
- [ ] Nginx proxying to application
- [ ] SSL certificate obtained and installed
- [ ] HTTP→HTTPS redirect working
- [ ] Certificate auto-renewal configured

## Application
- [ ] Web interface accessible via HTTPS
- [ ] SSL certificate valid in browser
- [ ] Transcript generation works end-to-end
- [ ] SSE connection functional
- [ ] File download works correctly

## Operations
- [ ] Application logs accessible
- [ ] Nginx logs accessible
- [ ] PM2 restart works
- [ ] System reboot test passed
- [ ] Application update procedure tested
- [ ] Log rotation configured

## Security
- [ ] Security headers present
- [ ] .env file permissions correct (600)
- [ ] Application runs as non-root user
- [ ] Only necessary ports exposed
- [ ] SSL/TLS configuration strong (A/A+ rating)

## Performance
- [ ] Gzip compression enabled
- [ ] Static files served efficiently
- [ ] Resource usage within limits
```

### Continuous Monitoring

After deployment, implement ongoing monitoring:

1. **Daily Checks**:
   - Application status: `pm2 list`
   - Nginx status: `sudo systemctl status nginx`
   - Disk space: `df -h`

2. **Weekly Checks**:
   - Certificate expiration: `sudo certbot certificates`
   - Log file sizes: `du -sh ~/.pm2/logs/*`
   - System updates: `sudo dnf check-update`

3. **Monthly Checks**:
   - Security updates: `sudo dnf update --security`
   - Backup verification
   - Performance review

### Testing Tools

| Tool | Purpose | Usage |
|------|---------|-------|
| `curl` | HTTP/HTTPS testing | `curl -I https://subdomain.example.com` |
| `dig` | DNS resolution | `dig subdomain.example.com +short` |
| `nginx -t` | Config validation | `sudo nginx -t` |
| `pm2 list` | Process status | `pm2 list` |
| `certbot certificates` | SSL verification | `sudo certbot certificates` |
| `firewall-cmd` | Firewall status | `sudo firewall-cmd --list-all` |
| `netstat` | Port listening | `sudo netstat -tlnp` |
| `systemctl` | Service status | `sudo systemctl status nginx` |
| `openssl` | SSL testing | `openssl s_client -connect domain:443` |
| `nmap` | Port scanning | `sudo nmap -p- <IP>` |

### Test Documentation

Document all test results in a deployment log:

```markdown
# Deployment Test Log

**Date**: YYYY-MM-DD
**Deployer**: [Name]
**VPS IP**: [IP Address]
**Domain**: subdomain.example.com

## Test Results

### Pre-Deployment
- [x] VPS accessible: ✓
- [x] DNS resolves: ✓ (IP: x.x.x.x)
- [x] Resources adequate: ✓ (2GB RAM, 40GB disk)

### Installation
- [x] Node.js v18.19.0: ✓
- [x] Git 2.43.0: ✓
- [x] PM2 5.3.0: ✓
- [x] Nginx 1.24.0: ✓
- [x] Certbot 2.8.0: ✓

[Continue with all test sections...]

## Issues Encountered

1. **Issue**: [Description]
   - **Resolution**: [How it was fixed]
   - **Time**: [Duration]

## Final Status

- Deployment: ✓ SUCCESS / ✗ FAILED
- Application URL: https://subdomain.example.com
- SSL Certificate: Valid until YYYY-MM-DD
- Notes: [Any additional notes]
```

This testing strategy ensures comprehensive validation of the deployment without relying on property-based testing, which is not applicable to infrastructure configuration tasks.

