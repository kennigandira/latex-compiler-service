# Stage 1: Build tectonic from source
FROM rust:1.82 as builder

# Install system dependencies required for Tectonic
RUN apt-get update && apt-get install -y \
    build-essential \
    libfontconfig1-dev \
    libgraphite2-dev \
    libharfbuzz-dev \
    libicu-dev \
    libssl-dev \
    zlib1g-dev \
    pkg-config \
    cmake \
    && rm -rf /var/lib/apt/lists/*

# Install tectonic
RUN cargo install tectonic

# Stage 2: Runtime image
FROM debian:bullseye-slim

# Copy tectonic binary from builder
COPY --from=builder /usr/local/cargo/bin/tectonic /usr/bin/tectonic

# Install Node.js for HTTP server
RUN apt-get update && \
    apt-get install -y curl && \
    curl -fsSL https://deb.nodesource.com/setup_18.x | bash - && \
    apt-get install -y nodejs && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /app

# Copy server code
COPY server.js package.json ./

# Install dependencies (if any)
RUN npm install

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s \
  CMD curl -f http://localhost:8080/health || exit 1

# Start server
CMD ["node", "server.js"]
