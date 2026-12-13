# Production image (not required for local development). Build:  docker build -t nunest-api .
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
RUN useradd --system --create-home app
COPY --from=build --chown=app:app /app ./
USER app
EXPOSE 4000
# Run `npm run db:migrate` as a deploy step before starting new versions.
CMD ["npm", "start"]
