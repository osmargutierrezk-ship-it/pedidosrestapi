/**
 * src/services/pedidosService.js
 * Servicio central — almacenamiento en memoria y lógica de negocio
 */

// Lazy getter para evitar dependencia circular (socketHandler ↔ pedidosService)
function getIO() {
  return require('../sockets/socketHandler').getIO();
}

// ──────────────────────────────────────────────
// Estado en memoria
// ──────────────────────────────────────────────

/** @type {Map<string, Pedido>} Mapa principal de pedidos activos */
const pedidos = new Map();

/** Configuración global mutable */
const config = {
  tiempoLimiteMinutos: 30,
};

/** Contadores de estadísticas */
const stats = {
  totalRecibidos: 0,
  totalCompletados: 0,
  totalCancelados: 0,
  totalExpirados: 0,
  inicioServidor: new Date().toISOString(),
};

// ──────────────────────────────────────────────
// Tipado (JSDoc)
// ──────────────────────────────────────────────
/**
 * @typedef {Object} Pedido
 * @property {string} numero_pedido
 * @property {string} hora
 * @property {string} estado  — 'activo' | 'completado' | 'cancelado' | 'expirado'
 * @property {number} timestamp — ms desde epoch cuando llegó
 */

// ──────────────────────────────────────────────
// CRUD en memoria
// ──────────────────────────────────────────────

/**
 * Agrega un pedido nuevo.
 * @returns {{ ok: boolean, error?: string, pedido?: Pedido }}
 */
function agregarPedido({ numero_pedido, hora }) {
  const key = String(numero_pedido).trim();

  if (!key) return { ok: false, error: 'numero_pedido es requerido' };
  if (!hora || !/^\d{2}:\d{2}$/.test(hora)) {
    return { ok: false, error: 'hora debe tener formato HH:mm' };
  }
  if (pedidos.has(key)) {
    return { ok: false, error: `El pedido #${key} ya existe` };
  }

  /** @type {Pedido} */
  const pedido = {
    numero_pedido: key,
    hora,
    estado: 'activo',
    timestamp: Date.now(),
  };

  pedidos.set(key, pedido);
  stats.totalRecibidos++;

  // Emitir a todos los clientes conectados
  try {
    getIO().emit('pedido:nuevo', pedido);
  } catch (_) { /* Socket aún no inicializado — ignorar */ }

  console.log(`[PEDIDO] Nuevo #${key} a las ${hora}`);
  return { ok: true, pedido };
}

/**
 * Actualiza el estado de un pedido.
 * @returns {{ ok: boolean, error?: string, pedido?: Pedido }}
 */
function actualizarEstado({ numero_pedido, realizado }) {
  const key = String(numero_pedido).trim();

  if (!key) return { ok: false, error: 'numero_pedido es requerido' };
  if (typeof realizado !== 'boolean') {
    return { ok: false, error: 'realizado debe ser true o false' };
  }

  const pedido = pedidos.get(key);
  if (!pedido) return { ok: false, error: `Pedido #${key} no encontrado` };
  if (pedido.estado !== 'activo') {
    return { ok: false, error: `Pedido #${key} ya fue procesado (${pedido.estado})` };
  }

  pedido.estado = realizado ? 'completado' : 'cancelado';

  if (realizado) stats.totalCompletados++;
  else stats.totalCancelados++;

  // Notificar en tiempo real
  try {
    getIO().emit('pedido:actualizado', { numero_pedido: key, estado: pedido.estado });
  } catch (_) { }

  // Eliminar de memoria tras la animación (3 s)
  setTimeout(() => pedidos.delete(key), 3500);

  console.log(`[PEDIDO] #${key} → ${pedido.estado}`);
  return { ok: true, pedido };
}

/**
 * Elimina todos los pedidos activos (reset manual).
 */
function resetearPedidos() {
  const ids = [...pedidos.keys()];
  pedidos.clear();
  try {
    getIO().emit('pedidos:reset', { ids });
  } catch (_) { }
  console.log(`[RESET] ${ids.length} pedidos eliminados`);
  return { ok: true, eliminados: ids.length };
}

/**
 * Devuelve lista de pedidos activos.
 */
function getPedidosActivos() {
  return [...pedidos.values()].filter(p => p.estado === 'activo');
}

/**
 * Devuelve las estadísticas actuales + config.
 */
function getStats() {
  return {
    ...stats,
    pedidosActivos: getPedidosActivos().length,
    tiempoLimiteMinutos: config.tiempoLimiteMinutos,
    uptimeSegundos: Math.floor(process.uptime()),
  };
}

/**
 * Actualiza el tiempo límite configurable.
 */
function setTiempoLimite(minutos) {
  const n = parseInt(minutos, 10);
  if (isNaN(n) || n < 1 || n > 1440) {
    return { ok: false, error: 'Valor inválido (1–1440 minutos)' };
  }
  config.tiempoLimiteMinutos = n;
  try {
    getIO().emit('config:actualizada', { tiempoLimiteMinutos: n });
  } catch (_) { }
  return { ok: true, tiempoLimiteMinutos: n };
}

function getTiempoLimite() {
  return config.tiempoLimiteMinutos;
}

// ──────────────────────────────────────────────
// Job de limpieza automática
// ──────────────────────────────────────────────

let cleanupInterval = null;

function startCleanupJob() {
  if (cleanupInterval) return;

  cleanupInterval = setInterval(() => {
    const ahora = Date.now();
    const limitems = config.tiempoLimiteMinutos * 60 * 1000;

    for (const [key, pedido] of pedidos.entries()) {
      if (pedido.estado !== 'activo') continue;

      const edad = ahora - pedido.timestamp;
      if (edad >= limitems) {
        pedido.estado = 'expirado';
        stats.totalExpirados++;

        try {
          getIO().emit('pedido:actualizado', {
            numero_pedido: key,
            estado: 'expirado',
          });
        } catch (_) { }

        setTimeout(() => pedidos.delete(key), 3500);
        console.log(`[TIMEOUT] Pedido #${key} expiró (${config.tiempoLimiteMinutos} min)`);
      }
    }
  }, 30_000); // revisar cada 30 segundos
}

module.exports = {
  agregarPedido,
  actualizarEstado,
  resetearPedidos,
  getPedidosActivos,
  getStats,
  setTiempoLimite,
  getTiempoLimite,
  startCleanupJob,
};
