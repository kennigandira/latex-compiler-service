# LaTeX Compiler Service

A self-hosted LaTeX compilation service that runs on Render.com's free tier. Uses Tectonic for reliable LaTeX to PDF conversion.

## Features

- ✅ Free hosting on Render.com (750 hours/month)
- ✅ Uses Tectonic compiler for consistent PDF quality
- ✅ Simple HTTP API
- ✅ CORS enabled for Cloudflare Workers
- ✅ Auto-restart and health checks
- ✅ Docker-based deployment

## API Endpoints

### Health Check
```bash
GET /health
```

Response:
```json
{
  "status": "ok",
  "service": "latex-compiler"
}
```

### Compile LaTeX to PDF
```bash
POST /compile
Content-Type: application/json

{
  "latex": "\\documentclass{article}\\begin{document}Hello World\\end{document}"
}
```

Response:
- Success: PDF binary (Content-Type: application/pdf)
- Error: JSON with error details

## Usage Example

```bash
# Test compilation
curl -X POST https://your-service.onrender.com/compile \
  -H "Content-Type: application/json" \
  -d '{"latex":"\\documentclass{article}\\begin{document}Test\\end{document}"}' \
  --output test.pdf
```

## Deployment

### Prerequisites
- GitHub account
- Render.com account (free tier)

### Steps

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/latex-compiler-service.git
   git push -u origin main
   ```

2. **Deploy to Render.com**
   - Go to https://render.com/
   - Sign up/login with GitHub
   - Click "New +" → "Web Service"
   - Select this repository
   - Render will auto-detect `render.yaml`
   - Click "Create Web Service"

3. **Wait for Deployment**
   - Initial build takes ~10-15 minutes
   - Service URL: `https://latex-compiler-abc123.onrender.com`

4. **Test Service**
   ```bash
   curl https://latex-compiler-abc123.onrender.com/health
   ```

## Configuration

### Environment Variables
- `PORT` - Server port (default: 8080)
- `NODE_ENV` - Environment (production/development)

### Limits
- Request payload: 10MB max
- Compilation timeout: 60 seconds
- Memory: 512MB (free tier)

## Local Development

```bash
# Install dependencies
npm install

# Start server
npm start

# Test locally
curl -X POST http://localhost:8080/compile \
  -H "Content-Type: application/json" \
  -d '{"latex":"\\documentclass{article}\\begin{document}Test\\end{document}"}' \
  --output test.pdf
```

## Architecture

```
Client (Cloudflare Worker)
    ↓
    POST /compile
    ↓
Docker Container (Render.com)
    ├── Tectonic (LaTeX compiler)
    ├── Node.js HTTP Server
    └── /tmp (temp files)
    ↓
    PDF Response
```

## Troubleshooting

### Cold Starts
Free tier services spin down after 15 minutes of inactivity. First request may take 30-60 seconds to wake up.

**Solution:** Use UptimeRobot (free) to ping `/health` every 5 minutes to keep service warm.

### Compilation Errors
Check the error response for LaTeX compilation details:
```json
{
  "error": "LaTeX compilation failed",
  "details": "! Undefined control sequence..."
}
```

## License

MIT

## Credits

Built for the Cari Kerja job search automation system.
