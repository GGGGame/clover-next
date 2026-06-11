const Transaction = require('../models/transaction');
const { SendData, ServerError, NotFound, Unauthorized } = require('../helpers/response');
const getter = require('../helpers/getter');

const transactionQuery = (locals, queryParams) => {
    const query = { user: locals.user.id };

    if (queryParams.type) {
        query.type = queryParams.type;
    }
    if (queryParams.category) {
        query.category = queryParams.category;
    }
    if (queryParams.startDate || queryParams.endDate) {
        query.date = {};
        if (queryParams.startDate) query.date.$gte = new Date(queryParams.startDate);
        if (queryParams.endDate) query.date.$lte = new Date(queryParams.endDate);
    }

    return query;
};

module.exports.get = async (req, res, next) => {
    try {
        const query = transactionQuery(res.locals, req.query);
        const data = await getter(Transaction, query, req, res, Transaction.getFields('listing'));

        return next(SendData(data));
    } catch (err) {
        return next(ServerError(err));
    }
};

module.exports.getById = async ({ params: { id } }, { locals: { user } }, next) => {
    try {
        const transaction = await Transaction.findById(id);
        if (!transaction) return next(NotFound());

        if (transaction.user.toString() !== user.id) return next(Unauthorized());

        return next(SendData(transaction.response('cp')));
    } catch (err) {
        return next(ServerError(err));
    }
};

module.exports.create = async ({ body }, { locals: { user } }, next) => {
    try {
        const transaction = new Transaction({
            ...body,
            user: user.id
        });

        await transaction.save();
        return next(SendData(transaction.response('cp')));
    } catch (err) {
        return next(ServerError(err));
    }
};

module.exports.update = async ({ params: { id }, body }, { locals: { user } }, next) => {
    try {
        const transaction = await Transaction.findById(id);
        if (!transaction) return next(NotFound());

        if (transaction.user.toString() !== user.id) return next(Unauthorized());

        Object.assign(transaction, body);
        await transaction.save();

        return next(SendData(transaction.response('cp')));
    } catch (err) {
        return next(ServerError(err));
    }
};

module.exports.delete = async ({ params: { id } }, { locals: { user } }, next) => {
    try {
        const transaction = await Transaction.findById(id);
        if (!transaction) return next(NotFound());

        if (transaction.user.toString() !== user.id) return next(Unauthorized());

        await transaction.softDelete();
        return next(SendData({ message: 'Transaction deleted successfully' }));
    } catch (err) {
        return next(ServerError(err));
    }
};
