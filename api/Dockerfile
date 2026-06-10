FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS development
COPY package*.json ./
RUN set -e && npm ci
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

FROM base AS builder
COPY package*.json ./
# Install all dependencies (including devDependencies needed for nest build)
RUN set -e && npm ci --verbose 2>&1 | tail -5 && echo "✓ npm ci completed"
COPY . .
# Generate Prisma client before building
RUN set -e && npx prisma generate && echo "✓ Prisma client generated"
# Run the NestJS build and fail loudly if it errors
RUN set -e && npm run build 2>&1; \
    EXIT_CODE=$?; \
    if [ $EXIT_CODE -ne 0 ]; then \
      echo "ERROR: npm run build failed with exit code $EXIT_CODE"; \
      exit $EXIT_CODE; \
    fi
# Verify dist/main.js was actually produced
RUN if [ ! -f /app/dist/main.js ]; then \
      echo "ERROR: dist/main.js not found after build — nest build produced no output"; \
      echo "Contents of /app/dist (if any):"; \
      ls -la /app/dist 2>/dev/null || echo "  (dist directory does not exist)"; \
      exit 1; \
    fi && echo "✓ dist/main.js verified"

FROM base AS production
ENV NODE_ENV=production
COPY package*.json ./
# Install only production dependencies
RUN set -e && npm ci --omit=dev && echo "✓ Production dependencies installed"
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY prisma ./prisma
EXPOSE 3000
CMD ["node", "dist/main"]
