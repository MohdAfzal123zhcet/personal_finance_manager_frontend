# Setup Instructions - Frontend at localhost:3000/pfms

## Option 1: Using a Simple HTTP Server (Recommended)

Since you want the frontend to run at `http://localhost:3000/pfms`, you can use a simple HTTP server setup:

### Step 1: Build the React App
```bash
cd "personalfinance FE"
npm run build
```

### Step 2: Serve with a Custom Server
Install a simple HTTP server that can handle path routing:
```bash
npm install -g serve
```

### Step 3: Serve the Built App at /pfms Path
```bash
serve -s build -p 3000 --single
```

Then manually navigate to: `http://localhost:3000/pfms`

## Option 2: Development Server with Proxy

For development with live reload, you can:

### Step 1: Install http-proxy-middleware
```bash
npm install --save-dev http-proxy-middleware
```

### Step 2: Create setupProxy.js
Create `src/setupProxy.js`:
```javascript
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    '/pfms',
    createProxyMiddleware({
      target: 'http://localhost:3000',
      changeOrigin: true,
      pathRewrite: {
        '^/pfms': '',
      },
    })
  );
};
```

### Step 3: Start Development Server
```bash
npm start
```

Access at: `http://localhost:3000/pfms`

## Option 3: Nginx Configuration (Production)

For production deployment with Nginx:

```nginx
server {
    listen 3000;
    server_name localhost;
    
    location /pfms {
        alias /path/to/your/build/folder;
        try_files $uri $uri/ /index.html;
    }
    
    location /pfms/api {
        proxy_pass http://localhost:8080/pfms;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Current Configuration

The app is currently configured with:
- **Homepage**: `/pfms` (for production builds)
- **Public URL**: `/pfms` (for asset loading)
- **API Base URL**: `http://localhost:8080/pfms`
- **Hash Routing**: Enabled for client-side navigation

## Recommended Development Workflow

1. **Backend**: Run Spring Boot at `http://localhost:8080/pfms`
   ```bash
   cd "personalfinance BE"
   ./mvnw spring-boot:run
   ```

2. **Frontend**: Use Option 1 or 2 above to run at `http://localhost:3000/pfms`

## URLs After Setup

- **Frontend**: `http://localhost:3000/pfms`
- **Analytics**: `http://localhost:3000/pfms#/`
- **Upload**: `http://localhost:3000/pfms#/upload`
- **Backend API**: `http://localhost:8080/pfms/api/transactions`

## Troubleshooting

1. **Assets not loading**: Ensure `PUBLIC_URL=/pfms` is set in `.env`
2. **API calls failing**: Verify backend is running on port 8080 with context `/pfms`
3. **Routing issues**: Hash routing should work regardless of base path
4. **CORS errors**: Ensure backend has CORS enabled for the frontend URL