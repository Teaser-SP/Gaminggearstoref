# 🛠️ Backend Setup - Copy & Paste Commands

**Goal:** Set up MERN backend for your Gaming Gear Store  
**Time:** ~2 hours  
**Difficulty:** Medium

---

## 📋 **STEP-BY-STEP COMMANDS**

### **STEP 1: Create Backend Folder** (1 minute)

```bash
# Run these commands in your project root directory
mkdir backend
cd backend
```

---

### **STEP 2: Initialize Node.js Project** (1 minute)

```bash
# Create package.json
npm init -y
```

---

### **STEP 3: Install Dependencies** (2-3 minutes)

```bash
# Install all required packages
npm install express mongoose bcryptjs jsonwebtoken dotenv cors cookie-parser

# Install development dependencies
npm install --save-dev nodemon

# Verify installation
npm list
```

---

### **STEP 4: Create Folder Structure** (1 minute)

```bash
# Create all folders at once
mkdir config controllers middleware models routes

# Create main files
touch server.js .env .gitignore
```

---

### **STEP 5: Update package.json** (1 minute)

Open `backend/package.json` and add these scripts:

```json
{
  "name": "gaming-gear-backend",
  "version": "1.0.0",
  "description": "Backend for Gaming Gear E-Commerce Store",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "seed": "node utils/seedProducts.js"
  },
  "keywords": ["ecommerce", "gaming", "mern"],
  "author": "Your Name",
  "license": "MIT"
}
```

---

### **STEP 6: Create .gitignore** (1 minute)

```bash
cat > .gitignore << 'EOF'
node_modules/
.env
.DS_Store
*.log
coverage/
.vscode/
EOF
```

---

### **STEP 7: Create .env File** (2 minutes)

```bash
cat > .env << 'EOF'
NODE_ENV=development
PORT=5000

# MongoDB - Choose ONE option:
# Option 1: Local MongoDB
MONGODB_URI=mongodb://localhost:27017/gaming-gear-store

# Option 2: MongoDB Atlas (Cloud) - Recommended
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/gaming-gear-store

# JWT Secret - CHANGE THIS!
JWT_SECRET=your-super-secret-jwt-key-please-change-this-to-something-random-and-long
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7

# Admin credentials (for initial setup)
ADMIN_EMAIL=admin@gaminggear.com
ADMIN_PASSWORD=Sai@7673#
EOF
```

**🔴 IMPORTANT:** Change the `JWT_SECRET` to a random string!

Generate a secure secret:
```bash
# On Mac/Linux
openssl rand -base64 32

# OR use this online tool:
# https://www.random.org/strings/
```

---

### **STEP 8: Install MongoDB** (5-10 minutes)

**Option A: Local MongoDB (Mac)**
```bash
# Install MongoDB
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Verify it's running
mongo --eval 'db.runCommand({ connectionStatus: 1 })'
```

**Option B: Local MongoDB (Ubuntu/Debian)**
```bash
# Import MongoDB GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Install MongoDB
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

**Option C: MongoDB Atlas (Cloud - RECOMMENDED)** ⭐

1. Go to https://www.mongodb.com/cloud/atlas/register
2. Create a free account
3. Create a new cluster (M0 free tier)
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Update `.env` with your connection string:

```bash
MONGODB_URI=mongodb+srv://yourusername:yourpassword@cluster0.xxxxx.mongodb.net/gaming-gear-store?retryWrites=true&w=majority
```

---

### **STEP 9: Create Server File** (5 minutes)

```bash
cat > server.js << 'EOF'
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Database connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// Basic route
app.get('/', (req, res) => {
  res.json({ message: 'Gaming Gear Store API' });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: err.message || 'Server Error' 
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
});
EOF
```

---

### **STEP 10: Test Server** (2 minutes)

```bash
# Start the server
npm run dev

# You should see:
# 🚀 Server running on port 5000
# ✅ MongoDB connected
```

Open another terminal and test:

```bash
# Test health check
curl http://localhost:5000/api/health

# You should see:
# {"status":"OK","message":"Server is running","timestamp":"..."}
```

**✅ SUCCESS!** Your backend is running!

---

## 🎯 **WHAT TO DO NEXT**

Now that your backend is set up, you need to create the models and routes. 

**Choose one:**

### **Option 1: I'll Create All Files For You** ⭐ **RECOMMENDED**

**Tell me:** 
> "Create all the backend files (models, controllers, routes)"

And I'll generate:
- User model
- Product model  
- Cart model
- Order model
- Auth controller
- Auth routes
- Product routes
- Cart routes
- Order routes

### **Option 2: Manual Setup**

Follow the detailed guide in `/MERN_AUTH_INTEGRATION.md` to create each file manually.

---

## 🧪 **VERIFY EVERYTHING WORKS**

### **Check MongoDB Connection**

```bash
# If using local MongoDB
mongo
show dbs
use gaming-gear-store
show collections
exit
```

### **Check Server**

```bash
# Terminal 1
cd backend
npm run dev

# Terminal 2
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "status": "OK",
  "message": "Server is running",
  "timestamp": "2025-12-26T..."
}
```

---

## 🐛 **TROUBLESHOOTING**

### **Problem: MongoDB won't connect**

**Error:** `MongoNetworkError: failed to connect to server`

**Solution:**
```bash
# Check if MongoDB is running
brew services list  # Mac
sudo systemctl status mongod  # Linux

# Restart MongoDB
brew services restart mongodb-community  # Mac
sudo systemctl restart mongod  # Linux
```

### **Problem: Port 5000 already in use**

**Error:** `EADDRINUSE: address already in use :::5000`

**Solution:**
```bash
# Find process using port 5000
lsof -i :5000

# Kill the process (replace PID with actual number)
kill -9 PID

# OR use a different port in .env
PORT=5001
```

### **Problem: npm install fails**

**Error:** `npm ERR! code EACCES`

**Solution:**
```bash
# Fix npm permissions
sudo chown -R $USER /usr/local/lib/node_modules

# OR use nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install node
```

---

## ✅ **COMPLETION CHECKLIST**

- [ ] `backend` folder created
- [ ] All dependencies installed
- [ ] `.env` file configured
- [ ] MongoDB running (local or Atlas)
- [ ] Server starts without errors
- [ ] Health check endpoint works
- [ ] No error messages in console

---

## 🚀 **READY FOR NEXT STEP!**

**You now have:**
- ✅ Backend server running
- ✅ MongoDB connected
- ✅ Express API ready
- ✅ Development environment set up

**Next steps:**
1. Create database models
2. Add authentication routes
3. Create product/cart/order APIs
4. Connect frontend to backend

**Tell me when you're ready and I'll help you with the next step!** 🎮

---

## 💡 **QUICK REFERENCE**

### **Common Commands**

```bash
# Start development server
cd backend
npm run dev

# Stop server
Ctrl + C

# Check MongoDB
mongo
show dbs
exit

# Install new package
npm install package-name

# Check logs
npm run dev | tee server.log
```

### **Important Files**

```
backend/
├── .env                  # Environment variables (NEVER commit!)
├── server.js            # Main server file
├── package.json         # Dependencies
├── models/              # Database schemas
├── routes/              # API endpoints
├── controllers/         # Business logic
└── middleware/          # Auth, error handling
```

---

**Questions? Issues? Need help?**  
**Just tell me and I'll help you debug!** 🔧
