/**
 * src/routes/stats.js
 * Rutas para estadísticas y configuración admin
 */

const { Router } = require('express');
const {
  obtenerStats,
  reset,
  cambiarTiempoLimite,
  obtenerConfig,
} = require('../controllers/statsController');

const router = Router();

router.get('/', obtenerStats);
router.get('/config', obtenerConfig);
router.post('/reset', reset);
router.post('/tiempo-limite', cambiarTiempoLimite);

module.exports = router;
