const http = require('http');
const { exec } = require('child_process');
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const PORT = process.env.PORT || 8080;

// Create server
const server = http.createServer((req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check endpoint
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'latex-compiler' }));
    return;
  }

  // Compile endpoint
  if (req.method === 'POST' && req.url === '/compile') {
    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
      // Prevent huge payloads (10MB limit)
      if (body.length > 10 * 1024 * 1024) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload too large' }));
        req.connection.destroy();
      }
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const latex = data.latex;

        if (!latex) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Missing latex field' }));
          return;
        }

        // Generate unique filename
        const id = crypto.randomBytes(8).toString('hex');
        const tmpDir = `/tmp/latex-${id}`;

        // Create temp directory
        fs.mkdirSync(tmpDir, { recursive: true });

        const texPath = path.join(tmpDir, 'input.tex');
        const pdfPath = path.join(tmpDir, 'input.pdf');

        // Write LaTeX file
        fs.writeFileSync(texPath, latex);

        // Compile with tectonic
        const cmd = `tectonic ${texPath} --outdir ${tmpDir}`;

        console.log(`[${id}] Compiling LaTeX...`);
        const startTime = Date.now();

        exec(cmd, { timeout: 60000, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
          const duration = Date.now() - startTime;

          // Cleanup function
          const cleanup = () => {
            try {
              fs.rmSync(tmpDir, { recursive: true, force: true });
            } catch (e) {
              console.error(`[${id}] Cleanup error:`, e.message);
            }
          };

          if (err) {
            console.error(`[${id}] Compilation failed (${duration}ms):`, stderr);
            cleanup();
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              error: 'LaTeX compilation failed',
              details: stderr.toString()
            }));
            return;
          }

          // Check if PDF was created
          if (!fs.existsSync(pdfPath)) {
            console.error(`[${id}] PDF not created (${duration}ms)`);
            cleanup();
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'PDF generation failed' }));
            return;
          }

          // Read PDF
          const pdf = fs.readFileSync(pdfPath);
          console.log(`[${id}] Success! (${duration}ms, ${pdf.length} bytes)`);

          // Send PDF
          res.writeHead(200, {
            'Content-Type': 'application/pdf',
            'Content-Length': pdf.length
          });
          res.end(pdf);

          // Cleanup after sending
          cleanup();
        });

      } catch (err) {
        console.error('Parse error:', err.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });

    return;
  }

  // 404 for other routes
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`LaTeX compiler service listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Compile endpoint: http://localhost:${PORT}/compile`);
});
