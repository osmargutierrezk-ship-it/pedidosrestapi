/**
 * src/routes/estado.js
 * Rutas para actualización de estado de pedidos
 */

const { Router } = require('express');
const { actualizarEstadoPedido } = require('../controllers/estadoController');

const router = Router();

// POST /api/estado
router.post('/', actualizarEstadoPedido);

module.exports = router;
