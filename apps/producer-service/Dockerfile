# Stage 1: Builder
# Use node:20-alpine as the base image for fast builds and small footprint.
FROM node:20-alpine AS builder

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and install all dependencies (including devDeps)
# We copy these files first to leverage Docker's build cache.
COPY package*.json ./
RUN npm install

# Copy the rest of the monorepo source code
COPY . .

# Build the specific application using the Nest CLI build command.
# -p specifies the project to build (the app name)
RUN npm run build producer-service

# ---

# Stage 2: Production (Final Image)
# Use a minimal node image for the final production environment.
FROM node:20-alpine AS production

# Set the working directory
WORKDIR /app

# Copy only the necessary package files for runtime dependencies
COPY package*.json ./
RUN npm install --only=production

# Copy the built files from the builder stage. This is the compiled JS.
COPY --from=builder /app/dist/apps/producer-service ./dist/

# Copy necessary configuration files (like monorepo's main nest-cli.json)
COPY --from=builder /app/nest-cli.json .

# Define the environment port
ENV PORT=3000

# The command to run the application
CMD ["node", "dist/main.js"]