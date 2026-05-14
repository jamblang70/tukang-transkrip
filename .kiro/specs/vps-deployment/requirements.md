# Requirements Document: VPS Deployment

## Introduction

This document specifies the requirements for deploying the YouTube Playlist Transcript Web Application to a Virtual Private Server (VPS) running OpenCloudOS with subdomain configuration, HTTPS support, and production-ready infrastructure. The application is already fully functional locally and requires no code changes—this deployment focuses on infrastructure setup, process management, reverse proxy configuration, and SSL certificate management.

## Glossary

- **VPS**: Virtual Private Server running OpenCloudOS (RHEL-based Linux distribution)
- **Application**: The YouTube Playlist Transcript Web Application (Node.js/Express)
- **Subdomain**: A DNS subdomain configured to point to the VPS IP address
- **Nginx**: Web server and reverse proxy software
- **PM2**: Node.js process manager for production deployments
- **SSL_Certificate**: TLS/SSL certificate for HTTPS encryption
- **Let's_Encrypt**: Free certificate authority providing SSL certificates
- **Certbot**: Tool for obtaining and renewing Let's Encrypt certificates
- **Repository**: GitHub repository containing the application source code
- **System_Administrator**: Person performing the deployment
- **DNF**: Package manager for OpenCloudOS (RHEL-based systems)
- **Firewall**: System firewall (firewalld) controlling network access
- **Environment_File**: Configuration file (.env) containing application settings

## Requirements

### Requirement 1: DNS Subdomain Configuration

**User Story:** As a system administrator, I want to configure a subdomain to point to my VPS, so that users can access the application via a memorable URL.

#### Acceptance Criteria

1. THE System_Administrator SHALL create an A record in the DNS provider pointing the Subdomain to the VPS IP address
2. THE System_Administrator SHALL verify DNS propagation using dig or nslookup commands
3. WHEN DNS propagation is complete, THE Subdomain SHALL resolve to the VPS IP address
4. THE DNS configuration SHALL use a TTL value appropriate for production use

### Requirement 2: Node.js Installation

**User Story:** As a system administrator, I want to install Node.js on the VPS, so that the application can run.

#### Acceptance Criteria

1. THE System_Administrator SHALL install Node.js LTS version using DNF package manager or NodeSource repository
2. THE System_Administrator SHALL verify Node.js installation by checking the version number
3. THE System_Administrator SHALL verify npm installation by checking the version number
4. THE installed Node.js version SHALL be 18.x or higher

### Requirement 3: Git Installation

**User Story:** As a system administrator, I want to install Git on the VPS, so that I can clone the application repository.

#### Acceptance Criteria

1. THE System_Administrator SHALL install Git using DNF package manager
2. THE System_Administrator SHALL verify Git installation by checking the version number
3. THE System_Administrator SHALL configure Git user name and email for commit operations

### Requirement 4: Application Repository Setup

**User Story:** As a system administrator, I want to clone the application repository to the VPS, so that I can deploy the application code.

#### Acceptance Criteria

1. THE System_Administrator SHALL create a dedicated directory for the Application in an appropriate location
2. THE System_Administrator SHALL clone the Repository to the VPS using Git
3. THE System_Administrator SHALL navigate to the application directory
4. THE System_Administrator SHALL verify that all application files are present after cloning

### Requirement 5: Application Dependencies Installation

**User Story:** As a system administrator, I want to install application dependencies, so that the application has all required Node.js packages.

#### Acceptance Criteria

1. WHEN in the application directory, THE System_Administrator SHALL run npm install to install dependencies
2. THE npm install command SHALL complete without errors
3. THE node_modules directory SHALL be created with all required packages
4. THE System_Administrator SHALL verify that package versions match those specified in package.json

### Requirement 6: Environment Configuration

**User Story:** As a system administrator, I want to configure environment variables, so that the application runs with production settings.

#### Acceptance Criteria

1. THE System_Administrator SHALL create an Environment_File in the application directory
2. THE Environment_File SHALL contain the PORT variable set to 3000
3. THE Environment_File SHALL contain the TEMP_DIR variable pointing to the temp directory path
4. THE Environment_File SHALL contain any additional configuration variables required by the Application
5. THE Environment_File SHALL have restricted file permissions to protect sensitive configuration

### Requirement 7: Directory Permissions

**User Story:** As a system administrator, I want to set appropriate directory permissions, so that the application can write temporary files.

#### Acceptance Criteria

1. THE System_Administrator SHALL verify that the temp directory exists in the application directory
2. THE temp directory SHALL have write permissions for the application process user
3. THE temp directory SHALL have appropriate ownership set to the application process user
4. THE System_Administrator SHALL verify directory permissions using ls command

### Requirement 8: PM2 Installation and Configuration

**User Story:** As a system administrator, I want to install PM2 process manager, so that the application runs reliably in production.

#### Acceptance Criteria

1. THE System_Administrator SHALL install PM2 globally using npm
2. THE System_Administrator SHALL verify PM2 installation by checking the version number
3. THE System_Administrator SHALL start the Application using PM2 with a descriptive process name
4. THE System_Administrator SHALL verify that the Application process is running using pm2 list command
5. THE System_Administrator SHALL save the PM2 process list for automatic restart

### Requirement 9: PM2 Auto-Start Configuration

**User Story:** As a system administrator, I want PM2 to start automatically on system reboot, so that the application remains available after server restarts.

#### Acceptance Criteria

1. THE System_Administrator SHALL generate a PM2 startup script for the system init system
2. THE System_Administrator SHALL execute the generated startup script with appropriate privileges
3. THE System_Administrator SHALL verify that PM2 is configured to start on system boot
4. WHEN the VPS reboots, THE PM2 process manager SHALL start automatically
5. WHEN PM2 starts, THE Application SHALL start automatically

### Requirement 10: PM2 Process Monitoring

**User Story:** As a system administrator, I want PM2 to monitor the application process, so that it automatically restarts on failure.

#### Acceptance Criteria

1. WHEN the Application process crashes, THE PM2 SHALL automatically restart the process
2. THE PM2 SHALL maintain process restart count and uptime statistics
3. THE System_Administrator SHALL be able to view process status using pm2 status command
4. THE System_Administrator SHALL be able to view application logs using pm2 logs command

### Requirement 11: Nginx Installation

**User Story:** As a system administrator, I want to install Nginx, so that I can configure a reverse proxy for the application.

#### Acceptance Criteria

1. THE System_Administrator SHALL install Nginx using DNF package manager
2. THE System_Administrator SHALL verify Nginx installation by checking the version number
3. THE System_Administrator SHALL enable Nginx service to start on system boot
4. THE System_Administrator SHALL start the Nginx service
5. THE System_Administrator SHALL verify that Nginx is running using systemctl status command

### Requirement 12: Nginx Reverse Proxy Configuration

**User Story:** As a system administrator, I want to configure Nginx as a reverse proxy, so that HTTP requests to the subdomain are forwarded to the Node.js application.

#### Acceptance Criteria

1. THE System_Administrator SHALL create an Nginx server block configuration file for the Subdomain
2. THE Nginx configuration SHALL listen on port 80 for HTTP requests
3. THE Nginx configuration SHALL proxy requests to the Application on localhost port 3000
4. THE Nginx configuration SHALL include proxy headers for client IP forwarding
5. THE Nginx configuration SHALL preserve the Host header when proxying requests
6. THE System_Administrator SHALL test the Nginx configuration for syntax errors
7. THE System_Administrator SHALL reload Nginx to apply the new configuration

### Requirement 13: Nginx WebSocket and SSE Support

**User Story:** As a system administrator, I want Nginx to support Server-Sent Events, so that real-time progress updates work correctly.

#### Acceptance Criteria

1. THE Nginx configuration SHALL include proxy_http_version 1.1 directive
2. THE Nginx configuration SHALL include Connection header upgrade support
3. THE Nginx configuration SHALL disable proxy buffering for SSE endpoints
4. THE Nginx configuration SHALL set appropriate proxy timeouts for long-lived connections
5. WHEN a client connects to the progress endpoint, THE SSE connection SHALL remain open and functional

### Requirement 14: Firewall Configuration

**User Story:** As a system administrator, I want to configure the firewall, so that HTTP and HTTPS traffic can reach the server while maintaining security.

#### Acceptance Criteria

1. THE System_Administrator SHALL verify that firewalld service is running
2. THE System_Administrator SHALL open port 80 for HTTP traffic in the Firewall
3. THE System_Administrator SHALL open port 443 for HTTPS traffic in the Firewall
4. THE System_Administrator SHALL reload the Firewall to apply changes
5. THE System_Administrator SHALL verify that ports 80 and 443 are open using firewall-cmd command

### Requirement 15: Certbot Installation

**User Story:** As a system administrator, I want to install Certbot, so that I can obtain SSL certificates from Let's Encrypt.

#### Acceptance Criteria

1. THE System_Administrator SHALL install Certbot using DNF package manager
2. THE System_Administrator SHALL install the Certbot Nginx plugin using DNF package manager
3. THE System_Administrator SHALL verify Certbot installation by checking the version number

### Requirement 16: SSL Certificate Acquisition

**User Story:** As a system administrator, I want to obtain an SSL certificate for the subdomain, so that the application can serve traffic over HTTPS.

#### Acceptance Criteria

1. THE System_Administrator SHALL run Certbot with the Nginx plugin to obtain an SSL_Certificate
2. THE System_Administrator SHALL provide the Subdomain as the certificate domain
3. THE System_Administrator SHALL provide a valid email address for certificate expiration notifications
4. THE Certbot SHALL verify domain ownership using HTTP-01 challenge
5. WHEN verification succeeds, THE Certbot SHALL obtain and install the SSL_Certificate
6. THE Certbot SHALL automatically configure Nginx to use the SSL_Certificate

### Requirement 17: HTTPS Configuration

**User Story:** As a system administrator, I want Nginx to serve the application over HTTPS, so that user data is encrypted in transit.

#### Acceptance Criteria

1. THE Nginx configuration SHALL listen on port 443 for HTTPS requests
2. THE Nginx configuration SHALL use the SSL_Certificate obtained from Let's Encrypt
3. THE Nginx configuration SHALL use the SSL private key obtained from Let's Encrypt
4. THE Nginx configuration SHALL include modern SSL/TLS security settings
5. WHEN a user accesses the Subdomain via HTTPS, THE connection SHALL be encrypted

### Requirement 18: HTTP to HTTPS Redirect

**User Story:** As a user, I want to be automatically redirected to HTTPS, so that my connection is always secure.

#### Acceptance Criteria

1. THE Nginx configuration SHALL redirect all HTTP requests on port 80 to HTTPS on port 443
2. THE redirect SHALL use HTTP status code 301 for permanent redirect
3. THE redirect SHALL preserve the request path and query parameters
4. WHEN a user accesses the Subdomain via HTTP, THE browser SHALL be redirected to HTTPS

### Requirement 19: Automatic Certificate Renewal

**User Story:** As a system administrator, I want SSL certificates to renew automatically, so that HTTPS remains functional without manual intervention.

#### Acceptance Criteria

1. THE Certbot installation SHALL include a systemd timer for automatic renewal
2. THE renewal timer SHALL check for certificate expiration daily
3. WHEN a certificate is within 30 days of expiration, THE Certbot SHALL attempt renewal
4. WHEN renewal succeeds, THE Certbot SHALL reload Nginx to use the new certificate
5. THE System_Administrator SHALL be able to test the renewal process using certbot renew --dry-run command

### Requirement 20: Application Health Verification

**User Story:** As a system administrator, I want to verify that the application is running correctly, so that I can confirm successful deployment.

#### Acceptance Criteria

1. THE System_Administrator SHALL access the Subdomain via HTTPS in a web browser
2. THE Application SHALL display the main interface without errors
3. THE System_Administrator SHALL test the transcript generation functionality with a sample playlist
4. THE Application SHALL generate transcripts and provide download functionality
5. THE System_Administrator SHALL verify that SSL certificate is valid and trusted by the browser

### Requirement 21: Log Management

**User Story:** As a system administrator, I want to access application logs, so that I can troubleshoot issues and monitor application behavior.

#### Acceptance Criteria

1. THE PM2 SHALL maintain application stdout and stderr logs
2. THE System_Administrator SHALL be able to view real-time logs using pm2 logs command
3. THE System_Administrator SHALL be able to view Nginx access logs in the standard log directory
4. THE System_Administrator SHALL be able to view Nginx error logs in the standard log directory
5. THE log files SHALL include timestamps for all log entries

### Requirement 22: Log Rotation

**User Story:** As a system administrator, I want logs to be rotated automatically, so that disk space is not exhausted by log files.

#### Acceptance Criteria

1. THE PM2 SHALL support log rotation configuration
2. THE System_Administrator SHALL configure PM2 log rotation with appropriate size limits
3. THE Nginx logs SHALL be rotated by the system logrotate utility
4. THE rotated logs SHALL be compressed to save disk space
5. THE old log files SHALL be deleted after a configured retention period

### Requirement 23: Security Best Practices

**User Story:** As a system administrator, I want the deployment to follow security best practices, so that the application and server are protected from common threats.

#### Acceptance Criteria

1. THE Application SHALL run as a non-root user
2. THE Environment_File SHALL have file permissions set to 600 or more restrictive
3. THE Nginx configuration SHALL include security headers such as X-Frame-Options and X-Content-Type-Options
4. THE Nginx configuration SHALL disable server version disclosure
5. THE System_Administrator SHALL keep the operating system and all packages updated with security patches

### Requirement 24: Deployment Documentation

**User Story:** As a system administrator, I want comprehensive deployment documentation, so that I can follow the deployment process step by step.

#### Acceptance Criteria

1. THE deployment documentation SHALL include all commands required for deployment
2. THE deployment documentation SHALL include explanations for each deployment step
3. THE deployment documentation SHALL include troubleshooting guidance for common issues
4. THE deployment documentation SHALL include verification steps to confirm successful deployment
5. THE deployment documentation SHALL be organized in sequential order matching the deployment workflow

### Requirement 25: Application Update Process

**User Story:** As a system administrator, I want a documented process for updating the application, so that I can deploy new versions safely.

#### Acceptance Criteria

1. THE update process SHALL include steps to pull latest code from the Repository
2. THE update process SHALL include steps to install new dependencies if package.json changed
3. THE update process SHALL include steps to restart the Application using PM2
4. THE update process SHALL include steps to verify the updated application is running correctly
5. THE update process SHALL minimize application downtime during updates

### Requirement 26: Backup Considerations

**User Story:** As a system administrator, I want guidance on backup procedures, so that I can protect against data loss.

#### Acceptance Criteria

1. THE deployment documentation SHALL identify files and directories that should be backed up
2. THE deployment documentation SHALL include the Environment_File in backup recommendations
3. THE deployment documentation SHALL include the SSL_Certificate and private key in backup recommendations
4. THE deployment documentation SHALL include the application directory in backup recommendations
5. THE deployment documentation SHALL recommend backup frequency and retention policies

### Requirement 27: Monitoring and Health Checks

**User Story:** As a system administrator, I want to monitor application health, so that I can detect and respond to issues quickly.

#### Acceptance Criteria

1. THE System_Administrator SHALL be able to check application process status using pm2 status command
2. THE System_Administrator SHALL be able to check Nginx status using systemctl status nginx command
3. THE System_Administrator SHALL be able to check SSL certificate expiration date using openssl command
4. THE System_Administrator SHALL be able to view system resource usage using top or htop commands
5. THE deployment documentation SHALL include commands for common monitoring tasks

### Requirement 28: Performance Optimization

**User Story:** As a system administrator, I want Nginx to optimize static file serving, so that the application performs efficiently.

#### Acceptance Criteria

1. THE Nginx configuration SHALL enable gzip compression for text-based content
2. THE Nginx configuration SHALL set appropriate cache headers for static assets
3. THE Nginx configuration SHALL serve static files directly without proxying to Node.js
4. THE Nginx configuration SHALL include client body size limits to prevent abuse
5. THE Nginx configuration SHALL include rate limiting for API endpoints to prevent abuse

### Requirement 29: Continuous Deployment Setup (Optional)

**User Story:** As a system administrator, I want to set up automatic deployment on code push, so that updates are deployed without manual intervention.

#### Acceptance Criteria

1. THE System_Administrator SHALL create a deployment script that pulls code, installs dependencies, and restarts the Application
2. THE System_Administrator SHALL configure a GitHub webhook to trigger the deployment script on push events
3. THE deployment script SHALL include error handling and rollback capabilities
4. THE deployment script SHALL log deployment activities for audit purposes
5. THE webhook endpoint SHALL be secured with a secret token to prevent unauthorized deployments

### Requirement 30: System Resource Requirements

**User Story:** As a system administrator, I want to know the minimum system requirements, so that I can ensure the VPS has adequate resources.

#### Acceptance Criteria

1. THE deployment documentation SHALL specify minimum RAM requirements for the Application
2. THE deployment documentation SHALL specify minimum CPU requirements for the Application
3. THE deployment documentation SHALL specify minimum disk space requirements for the Application
4. THE deployment documentation SHALL specify recommended VPS specifications for production use
5. THE deployment documentation SHALL include guidance on scaling for higher traffic volumes
