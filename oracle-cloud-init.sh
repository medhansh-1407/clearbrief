#!/bin/bash
# Oracle Cloud Always Free deployment script for ClearBrief
# Run on a fresh Ubuntu 22.04/24.04 instance (Ampere ARM or AMD)

set -e

echo "=== ClearBrief Oracle Cloud Setup ==="

# Update system
sudo apt-get update && sudo apt-get upgrade -y

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 for process management
sudo npm install -g pm2

# Install SQLite3 (for native compilation)
sudo apt-get install -y python3 make g++ sqlite3 libsqlite3-dev

# Create app directory
mkdir -p /home/ubuntu/clearbrief
cd /home/ubuntu/clearbrief

# Clone repo (replace with your fork if needed)
git clone https://github.com/medhansh-1407/clearbrief.git .

# Install production dependencies only
npm ci --only=production

# Create data directory for SQLite
mkdir -p /home/ubuntu/clearbrief/data

# Set environment variables
cat > /home/ubuntu/clearbrief/.env << 'EOF'
PORT=3002
NODE_ENV=production
ORACLE_CLOUD=true
EOF

# Create PM2 ecosystem file
cat > /home/ubuntu/clearbrief/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'clearbrief',
    script: 'index.js',
    cwd: '/home/ubuntu/clearbrief',
    env: {
      PORT: 3002,
      NODE_ENV: 'production'
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    error_file: '/home/ubuntu/clearbrief/logs/error.log',
    out_file: '/home/ubuntu/clearbrief/logs/out.log',
    log_file: '/home/ubuntu/clearbrief/logs/combined.log',
    time: true
  }]
};
EOF

# Create logs directory
mkdir -p /home/ubuntu/clearbrief/logs

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u ubuntu --hp /home/ubuntu

# Configure firewall (Oracle Cloud uses iptables by default)
sudo iptables -I INPUT 6 -p tcp --dport 3002 -j ACCEPT
sudo netfilter-persistent save

echo "=== Setup Complete ==="
echo "App running on port 3002"
echo "Access via: http://<YOUR_INSTANCE_PUBLIC_IP>:3002"
echo ""
echo "To view logs: pm2 logs clearbrief"
echo "To restart: pm2 restart clearbrief"
echo "To stop: pm2 stop clearbrief"