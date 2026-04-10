# Build stage
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install --network-timeout=100000

COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Install netcat for wait-for-db
RUN apk add --no-cache netcat-openbsd

COPY package*.json ./
RUN npm install --production

COPY --from=build /app/dist ./dist
COPY --from=build /app/migrations ./migrations
COPY entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 5000

ENTRYPOINT ["./entrypoint.sh"]
CMD ["npm", "start"]
