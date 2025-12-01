# Stage 1: Builder
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

RUN npm run build notification-service

# ---

# Stage 2: Production (Final Image)
FROM node:20-alpine AS production
WORKDIR /app
COPY package*.json ./
RUN npm install --only=production

# Copy the built files from the builder stage.
COPY --from=builder /app/dist/apps/notification-service ./dist/
COPY --from=builder /app/nest-cli.json .

ENV PORT=3001 

CMD ["node", "dist/main.js"]