const express = require('express');
const { isAuth } = require('../middlewares/isAuth');
const { validator } = require('../middlewares/validator');
const controller = require('../controllers/transactions');

const router = express.Router();

router
    .route('/')
    .get(isAuth, controller.get)
    .post(validator({ body: 'transaction' }), isAuth, controller.create);

router
    .route('/:id')
    .get(validator({ params: 'id' }), isAuth, controller.getById)
    .patch(validator({ body: 'transactionPatch', params: 'id' }), isAuth, controller.update)
    .delete(validator({ params: 'id' }), isAuth, controller.delete);

module.exports = router;
