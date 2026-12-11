# Build estático de Vite + servido con nginx (fallback SPA).
# En EasyPanel: las variables VITE_* se pasan como "Build Args" (se incrustan al compilar).

# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
# Caché de npm entre builds (BuildKit): si cambia el lockfile no se vuelve a bajar todo.
RUN --mount=type=cache,target=/root/.npm npm ci --prefer-offline --no-audit --no-fund

# Variables del frontend (ver .env.example). Deben existir en build, no en runtime.
# URL pública de la API, sin /api al final. Ej. https://api.operativai.com.mx
ARG VITE_API_URL=""
# Conectar Facebook en Canales
ARG VITE_META_APP_ID=""
ARG VITE_META_CONFIG_ID=""
ARG VITE_META_WA_CONFIG_ID=""
# Dominio público del sitio (canonical, sitemap, Open Graph, JSON-LD). Sin barra final.
ARG VITE_SITIO_URL="https://operativai.mx"
# Enlace (https) del botón flotante de WhatsApp Business. Vacío = número de ventas de src/lib/contenido.ts.
ARG VITE_WHATSAPP_NEGOCIO_URL=""
ENV VITE_API_URL=$VITE_API_URL \
    VITE_META_APP_ID=$VITE_META_APP_ID \
    VITE_META_CONFIG_ID=$VITE_META_CONFIG_ID \
    VITE_META_WA_CONFIG_ID=$VITE_META_WA_CONFIG_ID \
    VITE_SITIO_URL=$VITE_SITIO_URL \
    VITE_WHATSAPP_NEGOCIO_URL=$VITE_WHATSAPP_NEGOCIO_URL

COPY . .
RUN npm run build

# ---- runtime ----
FROM nginx:1.27-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY <<'EOF' /etc/nginx/conf.d/default.conf
server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;

  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml application/xml text/plain;

  # Assets con hash: caché larga.
  location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
  }

  # Imágenes propias (sin hash en el nombre): caché de 7 días.
  location /imagenes/ {
    add_header Cache-Control "public, max-age=604800";
    try_files $uri =404;
  }

  # Generados en el build (scripts/prerender.mjs).
  location = /robots.txt { add_header Cache-Control "public, max-age=3600"; try_files $uri =404; }
  location = /sitemap.xml { add_header Cache-Control "public, max-age=3600"; default_type application/xml; try_files $uri =404; }

  # Páginas públicas prerenderizadas: /whatsapp-ia -> whatsapp-ia.html (sin barra final; con barra se redirige).
  # Cualquier otra ruta (portal, gerencia...) cae en _app.html: la SPA vacía y con noindex.
  location / {
    rewrite ^/(.+)/$ /$1 permanent;
    add_header Cache-Control "no-cache";
    try_files $uri $uri.html $uri/ /_app.html;
  }
}
EOF
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
