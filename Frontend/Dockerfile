FROM node:20-slim

WORKDIR /app

# Copy package files first for better layer caching
COPY package.json package-lock.json ./
RUN npm ci

EXPOSE 5123

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
