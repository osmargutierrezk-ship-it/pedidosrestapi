/**
 * src/controllers/statsController.js
 * Controlador para estadísticas y configuración del panel admin
 */

const {
  getStats,
  resetearPedidos,
  setTiempoLimite,
  getTiempoLimite,
} = require('../services/pedidosService');

/** GET /api/stats — Estadísticas actuales */
function obtenerStats(req, res) {
  return res.json({ ok: true, data: getStats() });
}

/** POST /api/stats/reset — Resetear pedidos */
function reset(req, res) {
  const resultado = resetearPedidos();
  return res.json(resultado);
}

/** POST /api/stats/tiempo-limite — Cambiar tiempo límite */
function cambiarTiempoLimite(req, res) {
  const { minutos } = req.body;
  if (minutos === undefined) {
    return res.status(400).json({ ok: false, error: 'minutos es requerido' });
  }
  const resultado = setTiempoLimite(minutos);
  if (!resultado.ok) return res.status(400).json(resultado);
  return res.json(resultado);
}

/** GET /api/stats/config — Config actual */
function obtenerConfig(req, res) {
  return res.json({
    ok: true,
    data: { tiempoLimiteMinutos: getTiempoLimite() },
  });
}

module.exports = { obtenerStats, reset, cambiarTiempoLimite, obtenerConfig };
