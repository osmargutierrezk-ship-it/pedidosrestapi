/**
 * server.js — Punto de entrada del servidor
 * Sistema de pedidos en tiempo real para cocina de restaurante
 */

const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { initSocket } = require('./src/sockets/socketHandler');
const pedidosRouter = require('./src/routes/pedidos');
const estadoRouter = require('./src/routes/estado');
const statsRouter = require('./src/routes/stats');
const { startCleanupJob } = require('./src/services/pedidosService');

// ──────────────────────────────────────────────
// Configuración
// ──────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
const app = express();
const server = http.createServer(app);

// ──────────────────────────────────────────────
// Middlewares globales
// ──────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // Deshabilitado para permitir inline scripts/styles
}));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ──────────────────────────────────────────────
// Archivos estáticos (frontend)
// ──────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ──────────────────────────────────────────────
// Rutas API
// ──────────────────────────────────────────────
app.use('/api/pedidos', pedidosRouter);
app.use('/api/estado', estadoRouter);
app.use('/api/stats', statsRouter);

// ──────────────────────────────────────────────
// Ruta principal — sirve el frontend
// ──────────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ──────────────────────────────────────────────
// Manejo de errores 404
// ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// ──────────────────────────────────────────────
// Manejo de errores globales
// ──────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor',
  });
});

// ──────────────────────────────────────────────
// Inicializar Socket.io
// ──────────────────────────────────────────────
initSocket(server);

// ──────────────────────────────────────────────
// Iniciar job de limpieza automática (cada 30s)
// ──────────────────────────────────────────────
startCleanupJob();

// ──────────────────────────────────────────────
// Arrancar servidor
// ──────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`🍔 Restaurant Display corriendo en http://localhost:${PORT}`);
  console.log(`📡 WebSocket listo para conexiones`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido. Cerrando servidor...');
  server.close(() => process.exit(0));
});
