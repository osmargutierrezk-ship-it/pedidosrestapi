/**
 * src/routes/pedidos.js
 * Rutas para recepción de pedidos
 */

const { Router } = require('express');
const { crearPedido } = require('../controllers/pedidosController');

const router = Router();

// POST /api/pedidos
router.post('/', crearPedido);

// GET /api/pedidos (utilidad de debug)
router.get('/', (req, res) => {
  const { getPedidosActivos } = require('../services/pedidosService');
  res.json({ ok: true, pedidos: getPedidosActivos() });
});

module.exports = router;
