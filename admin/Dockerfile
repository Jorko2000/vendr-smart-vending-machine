FROM node:22.23.5-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:stable-alpine
ENV BACKEND_HOST=backend \
    CUSTOMER_APP_URL=http://localhost:5273
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/dxc-vending-ops/browser /usr/share/nginx/html
COPY runtime-config.js.template /usr/share/nginx/html/runtime-config.js.template
COPY docker-entrypoint/40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh
EXPOSE 80
HEALTHCHECK --interval=20s --timeout=3s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
