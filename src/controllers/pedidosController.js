/**
 * src/controllers/pedidosController.js
 * Controlador para recepción de pedidos
 */

const { agregarPedido } = require('../services/pedidosService');

/**
 * POST /api/pedidos
 * Body: { numero_pedido, hora }
 */
function crearPedido(req, res) {
  const { numero_pedido, hora } = req.body;

  // Validación básica de presencia
  if (numero_pedido === undefined || numero_pedido === null) {
    return res.status(400).json({ ok: false, error: 'numero_pedido es requerido' });
  }
  if (!hora) {
    return res.status(400).json({ ok: false, error: 'hora es requerida' });
  }

  const resultado = agregarPedido({ numero_pedido, hora });

  if (!resultado.ok) {
    // 409 Conflict si el pedido ya existe, 400 para otros errores
    const statusCode = resultado.error.includes('ya existe') ? 409 : 400;
    return res.status(statusCode).json(resultado);
  }

  return res.status(201).json(resultado);
}

module.exports = { crearPedido };
