/**
 * src/controllers/estadoController.js
 * Controlador para actualización de estado de pedidos
 */

const { actualizarEstado } = require('../services/pedidosService');

/**
 * POST /api/estado
 * Body: { numero_pedido, realizado: boolean }
 */
function actualizarEstadoPedido(req, res) {
  const { numero_pedido, realizado } = req.body;

  if (numero_pedido === undefined || numero_pedido === null) {
    return res.status(400).json({ ok: false, error: 'numero_pedido es requerido' });
  }
  if (realizado === undefined || realizado === null) {
    return res.status(400).json({ ok: false, error: 'realizado es requerido (true | false)' });
  }
  if (typeof realizado !== 'boolean') {
    return res.status(400).json({ ok: false, error: 'realizado debe ser un booleano' });
  }

  const resultado = actualizarEstado({ numero_pedido, realizado });

  if (!resultado.ok) {
    const statusCode = resultado.error.includes('no encontrado') ? 404 : 400;
    return res.status(statusCode).json(resultado);
  }

  return res.status(200).json(resultado);
}

module.exports = { actualizarEstadoPedido };
