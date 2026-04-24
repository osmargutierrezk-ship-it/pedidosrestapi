# ─────────────────────────────────────────────────
# STAGE 1: Dependencias
# ─────────────────────────────────────────────────
FROM node:20-alpine AS deps

# Directorio de trabajo
WORKDIR /app

# Copiar manifiestos de dependencias
COPY package*.json ./

# Instalar solo dependencias de producción
RUN npm ci --omit=dev --ignore-scripts

# ─────────────────────────────────────────────────
# STAGE 2: Imagen final de producción
# ─────────────────────────────────────────────────
FROM node:20-alpine AS runner

# Metadatos
LABEL maintainer="Restaurant Display System"
LABEL description="Kitchen display system - real-time order management"

# Variables de entorno por defecto
ENV NODE_ENV=production
ENV PORT=3000

# Usuario no-root para seguridad
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeapp -u 1001

WORKDIR /app

# Copiar dependencias desde stage anterior
COPY --from=deps --chown=nodeapp:nodejs /app/node_modules ./node_modules

# Copiar código fuente
COPY --chown=nodeapp:nodejs . .

# Crear carpeta public si no existe (para logo placeholder)
RUN mkdir -p /app/public && \
    chown -R nodeapp:nodejs /app/public

# Usar usuario no-root
USER nodeapp

# Exponer puerto (Render usa la env var PORT)
EXPOSE $PORT

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:$PORT/api/stats > /dev/null || exit 1

# Comando de inicio
CMD ["node", "server.js"]
