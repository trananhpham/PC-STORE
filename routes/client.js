const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');

const orderController = require('../controllers/orderController');

router.get('/store', clientController.getStore);
router.get('/product/:id', clientController.getProductDetail);
router.post('/cart/add', clientController.addToCart);
router.get('/cart', clientController.getCart);
router.get('/warranty/check', clientController.checkWarranty);
router.post('/checkout', orderController.postCheckout);

module.exports = router;
