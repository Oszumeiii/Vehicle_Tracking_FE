# Production bundle served by nginx; /api and /health go to the backend container
# (Vehicle_Tracking_BE compose.yaml, service "api"). See that repo's docs/DOCKER.md.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
