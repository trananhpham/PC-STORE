const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

const orderController = require('../controllers/orderController');

router.get('/', adminController.getDashboard);
router.get('/add', adminController.getAddComputer);
router.post('/add', adminController.postAddComputer);
router.get('/delete/:id', adminController.deleteComputer);
router.get('/serials/:id', adminController.getSerials);
router.post('/serials/add', adminController.postAddSerial);

router.get('/orders', orderController.getAdminOrders);
router.get('/orders/:id', orderController.getOrderDetails);

module.exports = router;
