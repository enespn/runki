# Targets: "dev" (compose, nodemon + bind mount) and "prod" (default, last stage).
FROM node:20-alpine AS dev
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["sh", "-c", "npm run migrate && npm run dev"]

FROM node:20-alpine AS prod
ENV NODE_ENV=production
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node . .
USER node
EXPOSE 3000
# Migrations run on start (sequelize-cli is a runtime dependency); DB credentials come from the environment.
CMD ["sh", "-c", "npm run migrate && node src/server.js"]
