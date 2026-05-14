# Task 5: Clone Application Repository to VPS

## Overview

This task involves cloning the YouTube Playlist Transcript Web Application repository from GitHub to the VPS and setting up the application directory structure with appropriate permissions.

**Repository URL**: https://github.com/jamblang70/tukang-transkrip.git

**Target Directory**: `/opt/tukang-transkrip`

**Requirements Satisfied**: 4.1, 4.2, 4.3, 4.4

---

## Prerequisites

Before executing this task, ensure:

- ✅ Task 1: DNS subdomain is configured
- ✅ Task 2: Node.js is installed (v18.x)
- ✅ Task 3: Git is installed and configured
- ✅ You have SSH access to the VPS
- ✅ You have sudo privileges on the VPS

---

## Step-by-Step Instructions

### Step 1: Create Application Directory

Create a dedicated directory for the application in `/opt`:

```bash
sudo mkdir -p /opt/tukang-transkrip
```

**Explanation**:
- `/opt` is the standard location for optional/third-party software on Linux systems
- `-p` flag creates parent directories if they don't exist
- `sudo` is required because `/opt` is owned by root

**Verification**:
```bash
ls -ld /opt/tukang-transkrip
```

**Expected Output**:
```
drwxr-xr-x 2 root root 4096 [date] /opt/tukang-transkrip
```

---

### Step 2: Clone the Repository

Clone the GitHub repository to the application directory:

```bash
cd /opt
sudo git clone https://github.com/jamblang70/tukang-transkrip.git tukang-transkrip
```

**Explanation**:
- `cd /opt` - Navigate to the parent directory
- `sudo git clone` - Clone with elevated privileges (required for writing to `/opt`)
- The repository URL points to the public GitHub repository
- `tukang-transkrip` at the end specifies the target directory name

**Expected Output**:
```
Cloning into 'tukang-transkrip'...
remote: Enumerating objects: [count], done.
remote: Counting objects: 100% ([count]/[count]), done.
remote: Compressing objects: 100% ([count]/[count]), done.
remote: Total [count] (delta [count]), reused [count] (delta [count]), pack-reused 0
Receiving objects: 100% ([count]/[count]), [size] KiB | [speed] KiB/s, done.
Resolving deltas: 100% ([count]/[count]), done.
```

**Troubleshooting**:

If you encounter errors:

1. **Error: "fatal: destination path 'tukang-transkrip' already exists"**
   - The directory already exists and is not empty
   - Solution: Remove the directory and try again:
     ```bash
     sudo rm -rf /opt/tukang-transkrip
     sudo git clone https://github.com/jamblang70/tukang-transkrip.git /opt/tukang-transkrip
     ```

2. **Error: "fatal: unable to access 'https://github.com/...': Could not resolve host"**
   - Network connectivity issue
   - Solution: Check internet connection:
     ```bash
     ping -c 3 github.com
     ```

3. **Error: "fatal: repository 'https://github.com/...' not found"**
   - Repository URL is incorrect or repository is private
   - Solution: Verify the repository URL in a web browser

---

### Step 3: Navigate to Application Directory

Change to the application directory:

```bash
cd /opt/tukang-transkrip
```

**Verification**:
```bash
pwd
```

**Expected Output**:
```
/opt/tukang-transkrip
```

---

### Step 4: Verify All Application Files Are Present

List all files and directories to confirm the repository was cloned successfully:

```bash
ls -la
```

**Expected Output** (should include these key files and directories):
```
total [size]
drwxr-xr-x  [count] root root [size] [date] .
drwxr-xr-x  [count] root root [size] [date] ..
drwxr-xr-x  [count] root root [size] [date] .git
-rw-r--r--  1 root root [size] [date] .gitignore
-rw-r--r--  1 root root [size] [date] .env.example
-rw-r--r--  1 root root [size] [date] README.md
-rw-r--r--  1 root root [size] [date] package.json
-rw-r--r--  1 root root [size] [date] package-lock.json
-rw-r--r--  1 root root [size] [date] server.js
-rw-r--r--  1 root root [size] [date] gabung-transkrip.js
drwxr-xr-x  [count] root root [size] [date] public
drwxr-xr-x  [count] root root [size] [date] services
drwxr-xr-x  [count] root root [size] [date] utils
drwxr-xr-x  [count] root root [size] [date] temp
drwxr-xr-x  [count] root root [size] [date] tests
```

**Critical Files to Verify**:

1. **server.js** - Main application entry point
   ```bash
   ls -l server.js
   ```

2. **package.json** - Dependencies manifest
   ```bash
   ls -l package.json
   ```

3. **public/** - Static files directory
   ```bash
   ls -l public/
   ```
   Should contain: `index.html`, `app.js`, `styles.css`

4. **services/** - Business logic
   ```bash
   ls -l services/
   ```
   Should contain: `transcriptService.js`, `sseManager.js`

5. **temp/** - Temporary files directory
   ```bash
   ls -ld temp/
   ```

**Verification Command** (check all critical files at once):
```bash
for file in server.js package.json public/index.html services/transcriptService.js temp; do
  if [ -e "$file" ]; then
    echo "✓ $file exists"
  else
    echo "✗ $file MISSING"
  fi
done
```

**Expected Output**:
```
✓ server.js exists
✓ package.json exists
✓ public/index.html exists
✓ services/transcriptService.js exists
✓ temp exists
```

---

### Step 5: Set Appropriate Ownership for Application Directory

The application should run as a non-root user for security. We'll set ownership to a dedicated application user.

#### Option A: Use Existing Non-Root User

If you have a non-root user (e.g., your regular SSH user):

```bash
# Replace 'username' with your actual username
sudo chown -R username:username /opt/tukang-transkrip
```

**Verification**:
```bash
ls -ld /opt/tukang-transkrip
```

**Expected Output**:
```
drwxr-xr-x [count] username username [size] [date] /opt/tukang-transkrip
```

#### Option B: Create Dedicated Application User (Recommended for Production)

Create a dedicated user for running the application:

```bash
# Create system user without home directory and login shell
sudo useradd -r -s /bin/false appuser

# Set ownership to the new user
sudo chown -R appuser:appuser /opt/tukang-transkrip
```

**Explanation**:
- `-r` creates a system user (UID < 1000)
- `-s /bin/false` prevents login (security best practice)
- `appuser` is the username (you can choose a different name)

**Verification**:
```bash
ls -ld /opt/tukang-transkrip
id appuser
```

**Expected Output**:
```
drwxr-xr-x [count] appuser appuser [size] [date] /opt/tukang-transkrip
uid=[number](appuser) gid=[number](appuser) groups=[number](appuser)
```

---

## Final Verification Checklist

Run these commands to verify the task is complete:

```bash
# 1. Verify directory exists
[ -d /opt/tukang-transkrip ] && echo "✓ Directory exists" || echo "✗ Directory missing"

# 2. Verify it's a git repository
[ -d /opt/tukang-transkrip/.git ] && echo "✓ Git repository" || echo "✗ Not a git repository"

# 3. Verify critical files exist
cd /opt/tukang-transkrip
[ -f server.js ] && echo "✓ server.js exists" || echo "✗ server.js missing"
[ -f package.json ] && echo "✓ package.json exists" || echo "✗ package.json missing"
[ -d public ] && echo "✓ public/ directory exists" || echo "✗ public/ directory missing"
[ -d services ] && echo "✓ services/ directory exists" || echo "✗ services/ directory missing"
[ -d temp ] && echo "✓ temp/ directory exists" || echo "✗ temp/ directory missing"

# 4. Verify ownership (replace 'username' with your actual user)
stat -c "%U:%G" /opt/tukang-transkrip
```

**All checks should show ✓**

---

## Summary

After completing this task, you should have:

- ✅ Created application directory at `/opt/tukang-transkrip`
- ✅ Cloned the GitHub repository successfully
- ✅ Verified all application files are present
- ✅ Set appropriate ownership for the application directory

**Next Steps**:

Proceed to **Task 6: Install application dependencies** where you will:
- Navigate to the application directory
- Run `npm install` to install Node.js dependencies
- Verify all packages are installed correctly

---

## Quick Reference Commands

```bash
# Complete task in one go (using existing user)
sudo mkdir -p /opt/tukang-transkrip
cd /opt
sudo git clone https://github.com/jamblang70/tukang-transkrip.git tukang-transkrip
sudo chown -R $USER:$USER /opt/tukang-transkrip
cd /opt/tukang-transkrip
ls -la

# Verify
pwd  # Should show: /opt/tukang-transkrip
ls -l server.js package.json  # Should list both files
```

---

## Notes

- **Security**: The application will run as a non-root user (configured in later tasks with PM2)
- **Permissions**: Current permissions (755 for directories, 644 for files) are appropriate
- **Git Repository**: The `.git` directory is preserved for future updates
- **No Code Changes**: The application code is used as-is from the repository
- **Temp Directory**: The `temp/` directory will be used for storing generated transcript files

---

## Troubleshooting

### Issue: Permission Denied

**Symptom**:
```
mkdir: cannot create directory '/opt/tukang-transkrip': Permission denied
```

**Solution**:
Use `sudo` for commands that modify `/opt`:
```bash
sudo mkdir -p /opt/tukang-transkrip
```

---

### Issue: Git Not Found

**Symptom**:
```
bash: git: command not found
```

**Solution**:
Install Git (Task 3 should have been completed):
```bash
sudo dnf install -y git
```

---

### Issue: Slow Clone Speed

**Symptom**:
Clone is taking a very long time

**Solution**:
1. Check network speed:
   ```bash
   curl -s https://raw.githubusercontent.com/sivel/speedtest-cli/master/speedtest.py | python3 -
   ```

2. Use shallow clone (faster, but no git history):
   ```bash
   sudo git clone --depth 1 https://github.com/jamblang70/tukang-transkrip.git /opt/tukang-transkrip
   ```

---

### Issue: Directory Already Exists

**Symptom**:
```
fatal: destination path 'tukang-transkrip' already exists and is not an empty directory.
```

**Solution**:
Remove existing directory and clone again:
```bash
sudo rm -rf /opt/tukang-transkrip
cd /opt
sudo git clone https://github.com/jamblang70/tukang-transkrip.git tukang-transkrip
```

---

## Additional Information

### Repository Structure

The cloned repository contains:

```
tukang-transkrip/
├── .env.example          # Environment configuration template
├── .gitignore           # Git ignore rules
├── README.md            # Project documentation
├── package.json         # Node.js dependencies
├── package-lock.json    # Locked dependency versions
├── server.js            # Express server (main entry point)
├── gabung-transkrip.js  # Transcript merging utility
├── public/              # Static web files
│   ├── index.html       # Main web interface
│   ├── app.js           # Client-side JavaScript
│   └── styles.css       # Styling
├── services/            # Business logic
│   ├── transcriptService.js  # YouTube transcript fetching
│   └── sseManager.js         # Server-Sent Events management
├── utils/               # Utility functions
│   ├── validation.js    # Input validation
│   └── formatting.js    # Text formatting
├── temp/                # Temporary transcript storage
└── tests/               # Test files
    ├── api.test.js
    ├── formatting.test.js
    └── transcriptService.test.js
```

### Why `/opt/tukang-transkrip`?

- `/opt` is the standard Linux directory for optional/third-party software
- Keeps application separate from system files
- Easy to backup and manage
- Standard location for production deployments
- Consistent with Linux Filesystem Hierarchy Standard (FHS)

### Git Repository Benefits

Keeping the `.git` directory allows:
- Easy updates: `git pull origin main`
- Version tracking
- Rollback capability: `git checkout <commit>`
- Branch switching if needed

---

## Task Completion

✅ **Task 5 is complete when**:

1. Directory `/opt/tukang-transkrip` exists
2. Repository is cloned with all files present
3. Critical files verified (server.js, package.json, public/, services/, temp/)
4. Ownership set to non-root user
5. You can navigate to the directory: `cd /opt/tukang-transkrip`

**Proceed to Task 6: Install application dependencies**
