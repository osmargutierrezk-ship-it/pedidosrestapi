/**
 * src/sockets/socketHandler.js
 * Gestión de WebSockets con Socket.io
 * Patrón Singleton para acceder a `io` desde cualquier módulo
 */

const { Server } = require('socket.io');
const { getPedidosActivos, getStats } = require('../services/pedidosService');

/** @type {Server|null} */
let io = null;

/**
 * Inicializa Socket.io y registra eventos.
 * Llamar una sola vez desde server.js
 */
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    pingTimeout: 60_000,
    pingInterval: 25_000,
  });

  io.on('connection', (socket) => {
    console.log(`[SOCKET] Cliente conectado: ${socket.id}`);

    // Al conectarse, enviar estado actual inmediatamente
    socket.emit('estado:inicial', {
      pedidos: getPedidosActivos(),
      stats: getStats(),
    });

    // Ping de latencia (el cliente puede usarlo para mostrar latencia)
    socket.on('ping:cliente', () => {
      socket.emit('pong:servidor', { timestamp: Date.now() });
    });

    socket.on('disconnect', (reason) => {
      console.log(`[SOCKET] Cliente desconectado: ${socket.id} — ${reason}`);
    });

    socket.on('error', (err) => {
      console.error(`[SOCKET ERROR] ${socket.id}:`, err.message);
    });
  });

  console.log('[SOCKET] Socket.io inicializado');
  return io;
}

/**
 * Devuelve la instancia de io.
 * Lanzar error si no ha sido inicializado aún.
 */
function getIO() {
  if (!io) throw new Error('Socket.io no ha sido inicializado');
  return io;
}

/**
 * Emite la cantidad de clientes conectados a todos.
 * Se llama periódicamente para el panel de admin.
 */
function broadcastServerStats() {
  if (!io) return;
  io.emit('server:stats', {
    clientesConectados: io.engine.clientsCount,
    timestamp: Date.now(),
  });
}

// Broadcast de stats del servidor cada 5 segundos
setInterval(broadcastServerStats, 5_000);

module.exports = { initSocket, getIO };
