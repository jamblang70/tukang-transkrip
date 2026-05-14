# Implementation Plan: VPS Deployment

## Overview

This implementation plan provides step-by-step tasks for deploying the YouTube Playlist Transcript Web Application to a Virtual Private Server (VPS) running OpenCloudOS. The deployment establishes production-ready infrastructure with automated process management, reverse proxy configuration, SSL/HTTPS encryption, and operational monitoring.

**Deployment Approach**: Sequential infrastructure setup starting with prerequisites (DNS, runtime), followed by application deployment, web server configuration, SSL setup, and operational procedures.

**Key Principles**:
- No application code changes required
- Infrastructure-focused tasks only
- Each task builds on previous configuration
- Verification steps included throughout
- Security best practices enforced

## Tasks

### Phase 1: Prerequisites and Environment Setup

- [x] 1. Configure DNS subdomain to point to VPS IP address
  - Create A record in DNS provider pointing subdomain to VPS public IP
  - Set TTL to 3600 seconds (1 hour)
  - Verify DNS propagation using `dig` and `nslookup` commands
  - Document the subdomain and IP address for reference
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Install Node.js runtime environment on VPS
  - SSH into the VPS as root or sudo user
  - Add NodeSource repository for Node.js 18.x LTS
  - Install Node.js and npm using DNF package manager
  - Verify installation by checking Node.js version (should be v18.x.x)
  - Verify npm version (should be 9.x.x or higher)
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 3. Install and configure Git version control
  - Install Git using DNF package manager
  - Verify Git installation by checking version
  - Configure Git global user name and email for system operations
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 4. Checkpoint - Verify prerequisites are complete
  - Ensure DNS resolves to VPS IP
  - Ensure Node.js and npm are installed with correct versions
  - Ensure Git is installed and configured
  - Ask the user if questions arise

### Phase 2: Application Deployment

- [x] 5. Clone application repository to VPS
  - Create application directory at `/opt/tukang-transkrip`
  - Clone the GitHub repository to the application directory
  - Verify all application files are present after cloning
  - Set appropriate ownership for application directory
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 6. Install application dependencies
  - Navigate to application directory
  - Run `npm install` to install all dependencies from package.json
  - Verify node_modules directory is created
  - Verify all required packages are installed without errors
  - Check for any security vulnerabilities using `npm audit`
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 7. Create and configure environment file
  - Create `.env` file in application directory
  - Add PORT variable set to 3000
  - Add TEMP_DIR variable pointing to `./temp`
  - Add RATE_LIMIT_MAX variable set to 10
  - Set file permissions to 600 (owner read/write only)
  - Verify permissions using `ls -l` command
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 8. Configure directory permissions for temp storage
  - Verify temp directory exists in application directory
  - Set write permissions for application process user
  - Set ownership to application process user
  - Test write access by creating and deleting a test file
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [ ] 9. Checkpoint - Verify application is ready
  - Ensure repository is cloned completely
  - Ensure dependencies are installed
  - Ensure .env file exists with correct permissions
  - Ensure temp directory is writable
  - Ask the user if questions arise

### Phase 3: Process Management with PM2

- [ ] 10. Install and configure PM2 process manager
  - Install PM2 globally using npm
  - Verify PM2 installation by checking version
  - Start application using PM2 with process name "tukang-transkrip"
  - Verify application process is running using `pm2 list`
  - Save PM2 process list for persistence
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 11. Configure PM2 auto-start on system reboot
  - Generate PM2 startup script for systemd
  - Execute the generated startup script with appropriate privileges
  - Verify PM2 is configured to start on boot
  - Test by checking systemd service status
  - Document the startup configuration
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 12. Verify PM2 process monitoring and auto-restart
  - Check PM2 maintains restart count and uptime statistics
  - Verify process status using `pm2 status` command
  - Test viewing application logs using `pm2 logs` command
  - Simulate crash by killing process and verify auto-restart
  - Document PM2 monitoring commands for operations
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [ ] 13. Checkpoint - Verify PM2 is managing application
  - Ensure application is running under PM2
  - Ensure PM2 auto-start is configured
  - Ensure application restarts automatically on failure
  - Ensure logs are accessible via PM2
  - Ask the user if questions arise

### Phase 4: Nginx Reverse Proxy Configuration

- [ ] 14. Install and enable Nginx web server
  - Install Nginx using DNF package manager
  - Verify Nginx installation by checking version
  - Enable Nginx service to start on system boot
  - Start Nginx service
  - Verify Nginx is running using `systemctl status` command
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ] 15. Create initial Nginx reverse proxy configuration (HTTP only)
  - Create Nginx server block configuration file at `/etc/nginx/conf.d/tukang-transkrip.conf`
  - Configure server to listen on port 80 for HTTP requests
  - Configure proxy_pass to forward requests to localhost:3000
  - Add proxy headers for client IP forwarding and Host preservation
  - Add Connection upgrade headers for WebSocket/SSE support
  - Set appropriate proxy timeouts (60 seconds)
  - Test Nginx configuration syntax using `nginx -t`
  - Reload Nginx to apply configuration
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

- [ ] 16. Configure Nginx for Server-Sent Events (SSE) support
  - Add special location block for `/api/progress/` endpoint
  - Disable proxy buffering for SSE endpoint (`proxy_buffering off`)
  - Disable caching for SSE endpoint (`proxy_cache off`)
  - Set HTTP version to 1.1 (`proxy_http_version 1.1`)
  - Configure Connection header for keep-alive
  - Set long timeout for SSE connections (3600 seconds)
  - Enable chunked transfer encoding
  - Test configuration and reload Nginx
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [ ] 17. Add Nginx security headers and optimizations
  - Add X-Frame-Options header set to SAMEORIGIN
  - Add X-Content-Type-Options header set to nosniff
  - Add X-XSS-Protection header
  - Hide Nginx version with `server_tokens off`
  - Set client_max_body_size to 10M for playlist processing
  - Enable gzip compression for text-based content
  - Configure gzip types for various content types
  - Test configuration and reload Nginx
  - _Requirements: 23.3, 23.4, 28.1, 28.4_

- [ ] 18. Checkpoint - Verify Nginx is proxying to application
  - Ensure Nginx is running and enabled
  - Ensure HTTP requests to subdomain reach the application
  - Ensure application responds correctly through Nginx
  - Test SSE endpoint functionality
  - Ask the user if questions arise

### Phase 5: Firewall Configuration

- [ ] 19. Configure firewall to allow HTTP and HTTPS traffic
  - Verify firewalld service is running
  - Start and enable firewalld if not running
  - Open port 80 for HTTP traffic using `firewall-cmd --permanent --add-service=http`
  - Open port 443 for HTTPS traffic using `firewall-cmd --permanent --add-service=https`
  - Reload firewall to apply changes
  - Verify ports are open using `firewall-cmd --list-services`
  - Test external access to HTTP port
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ] 20. Checkpoint - Verify firewall allows web traffic
  - Ensure firewalld is running
  - Ensure ports 80 and 443 are open
  - Ensure application is accessible from external network
  - Ask the user if questions arise

### Phase 6: SSL/TLS Certificate Setup

- [ ] 21. Install Certbot for Let's Encrypt certificates
  - Install Certbot using DNF package manager
  - Install Certbot Nginx plugin using DNF
  - Verify Certbot installation by checking version
  - _Requirements: 15.1, 15.2, 15.3_

- [ ] 22. Obtain SSL certificate from Let's Encrypt
  - Run Certbot with Nginx plugin: `sudo certbot --nginx -d subdomain.example.com`
  - Provide valid email address for certificate expiration notifications
  - Agree to Let's Encrypt Terms of Service
  - Allow Certbot to verify domain ownership using HTTP-01 challenge
  - Allow Certbot to automatically configure Nginx for HTTPS
  - Choose to redirect HTTP to HTTPS when prompted
  - Verify certificate is obtained and installed successfully
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_

- [ ] 23. Verify HTTPS configuration and HTTP redirect
  - Verify Nginx listens on port 443 for HTTPS
  - Verify SSL certificate and private key paths in Nginx config
  - Verify modern SSL/TLS security settings are applied
  - Test HTTPS connection using browser
  - Test HTTP to HTTPS redirect (should return 301)
  - Verify redirect preserves request path and query parameters
  - Check SSL certificate validity in browser
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 18.1, 18.2, 18.3, 18.4_

- [ ] 24. Configure automatic SSL certificate renewal
  - Verify Certbot systemd timer is installed and enabled
  - Check renewal timer status using `systemctl status certbot-renew.timer`
  - Test certificate renewal process using `certbot renew --dry-run`
  - Verify renewal timer runs twice daily
  - Verify Nginx reloads automatically after renewal
  - Document renewal verification commands
  - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5_

- [ ] 25. Add HSTS security header to HTTPS configuration
  - Add Strict-Transport-Security header to HTTPS server block
  - Set max-age to 31536000 (1 year)
  - Include includeSubDomains directive
  - Test configuration and reload Nginx
  - Verify header is present using curl
  - _Requirements: 23.3_

- [ ] 26. Checkpoint - Verify SSL/TLS is fully configured
  - Ensure HTTPS is working correctly
  - Ensure HTTP redirects to HTTPS
  - Ensure SSL certificate is valid and trusted
  - Ensure automatic renewal is configured
  - Ensure security headers are present
  - Ask the user if questions arise

### Phase 7: Security Hardening

- [ ] 27. Verify application runs as non-root user
  - Check PM2 process user using `ps aux | grep node`
  - Verify application process is not running as root
  - If running as root, create dedicated application user
  - Reconfigure PM2 to run as non-root user
  - Update file ownership for application directory
  - _Requirements: 23.1_

- [ ] 28. Verify file permissions for sensitive files
  - Check .env file permissions (should be 600)
  - Check SSL certificate file permissions
  - Check application directory ownership
  - Correct any permission issues found
  - Document correct permission settings
  - _Requirements: 23.2_

- [ ] 29. Verify port 3000 is not publicly accessible
  - Test external access to port 3000 (should fail)
  - Use nmap to scan VPS ports from external network
  - Verify only ports 22, 80, 443 are accessible
  - Document port security configuration
  - _Requirements: Security best practices_

- [ ] 30. Checkpoint - Verify security hardening is complete
  - Ensure application runs as non-root user
  - Ensure sensitive files have correct permissions
  - Ensure only necessary ports are exposed
  - Ensure all security headers are configured
  - Ask the user if questions arise

### Phase 8: Logging and Monitoring Setup

- [ ] 31. Configure PM2 log rotation
  - Install PM2 log rotation module: `pm2 install pm2-logrotate`
  - Configure max log size to 10MB
  - Configure log retention to 7 days
  - Enable log compression
  - Verify log rotation configuration
  - _Requirements: 22.1, 22.2, 22.4, 22.5_

- [ ] 32. Verify Nginx log rotation configuration
  - Check Nginx logrotate configuration at `/etc/logrotate.d/nginx`
  - Verify daily rotation is configured
  - Verify 14-day retention policy
  - Verify compression is enabled
  - Test logrotate configuration
  - _Requirements: 22.3, 22.4, 22.5_

- [ ] 33. Document log access procedures
  - Document PM2 log locations and access commands
  - Document Nginx log locations and access commands
  - Document system log locations
  - Create quick reference guide for log access
  - Test all documented log access commands
  - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.5_

- [ ] 34. Checkpoint - Verify logging is configured
  - Ensure PM2 logs are accessible and rotating
  - Ensure Nginx logs are accessible and rotating
  - Ensure log access commands are documented
  - Ask the user if questions arise

### Phase 9: Operational Procedures

- [ ] 35. Document application update procedure
  - Create step-by-step update procedure document
  - Include commands for pulling latest code from repository
  - Include commands for installing new dependencies
  - Include commands for restarting application with PM2
  - Include verification steps for updated application
  - Test update procedure with current version
  - _Requirements: 25.1, 25.2, 25.3, 25.4, 25.5_

- [ ] 36. Document backup procedures and recommendations
  - Identify files and directories requiring backup
  - Document backup of .env file
  - Document backup of SSL certificates and private keys
  - Document backup of application directory
  - Recommend backup frequency and retention policies
  - Create backup script or document manual backup commands
  - _Requirements: 26.1, 26.2, 26.3, 26.4, 26.5_

- [ ] 37. Document monitoring and health check procedures
  - Document commands for checking application process status
  - Document commands for checking Nginx status
  - Document commands for checking SSL certificate expiration
  - Document commands for checking system resource usage
  - Create monitoring checklist for daily/weekly/monthly tasks
  - _Requirements: 27.1, 27.2, 27.3, 27.4, 27.5_

- [ ] 38. Document system resource requirements
  - Specify minimum RAM requirements (1GB minimum, 2GB recommended)
  - Specify minimum CPU requirements (1 core minimum, 2 cores recommended)
  - Specify minimum disk space requirements (10GB minimum, 20GB recommended)
  - Document recommended VPS specifications for production
  - Include guidance on scaling for higher traffic volumes
  - _Requirements: 30.1, 30.2, 30.3, 30.4, 30.5_

### Phase 10: Deployment Verification and Testing

- [ ] 39. Perform comprehensive deployment verification
  - Access application via HTTPS in web browser
  - Verify SSL certificate is valid and trusted
  - Test transcript generation with sample YouTube playlist
  - Verify progress updates work correctly (SSE)
  - Test file download functionality
  - Verify all application features work in production
  - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5_

- [ ] 40. Test system reboot and auto-start functionality
  - Reboot the VPS using `sudo reboot`
  - Wait for system to come back online
  - Verify Nginx starts automatically
  - Verify PM2 starts automatically
  - Verify application starts automatically under PM2
  - Test application accessibility after reboot
  - _Requirements: 9.4, 9.5_

- [ ] 41. Verify security configuration with external tools
  - Test SSL/TLS configuration using SSL Labs (ssllabs.com/ssltest)
  - Verify security headers using securityheaders.com
  - Scan ports using nmap from external network
  - Verify only necessary ports are exposed
  - Document security test results
  - _Requirements: 23.3, 23.4, 23.5_

- [ ] 42. Create deployment documentation and runbook
  - Compile all deployment steps into comprehensive documentation
  - Include all commands used during deployment
  - Include explanations for each deployment step
  - Include troubleshooting guidance for common issues
  - Include verification steps to confirm successful deployment
  - Organize documentation in sequential order
  - _Requirements: 24.1, 24.2, 24.3, 24.4, 24.5_

- [ ] 43. Final checkpoint - Deployment complete
  - Ensure all deployment tasks are completed
  - Ensure application is accessible via HTTPS
  - Ensure all security measures are in place
  - Ensure operational procedures are documented
  - Ensure monitoring and logging are configured
  - Provide deployment summary to user

## Notes

- **No Code Changes Required**: This deployment involves only infrastructure setup and configuration. The application code remains unchanged.
- **Sequential Execution**: Tasks must be executed in order as each task builds on previous configuration.
- **Checkpoints**: Regular checkpoints ensure incremental validation and provide opportunities to address issues before proceeding.
- **Security First**: Security hardening tasks are integrated throughout the deployment, not added as an afterthought.
- **Documentation**: Operational procedures are documented during deployment to ensure maintainability.
- **Testing**: Comprehensive verification ensures the deployment is production-ready.

## Task Execution Guidelines

1. **Prerequisites**: Ensure you have root or sudo access to the VPS before starting
2. **DNS Configuration**: Complete DNS setup first and wait for propagation before proceeding
3. **Backup**: Take VPS snapshot before starting deployment if possible
4. **Testing**: Test each component after configuration before moving to next task
5. **Documentation**: Document any deviations from standard procedure or issues encountered
6. **Rollback Plan**: Be prepared to rollback changes if critical issues arise

## Success Criteria

The deployment is considered successful when:

- ✅ Application is accessible via HTTPS at the configured subdomain
- ✅ SSL certificate is valid and automatically renewing
- ✅ HTTP traffic redirects to HTTPS
- ✅ Application restarts automatically on failure and system reboot
- ✅ All security headers and hardening measures are in place
- ✅ Logs are accessible and rotating properly
- ✅ Operational procedures are documented
- ✅ All 30 requirements are satisfied
