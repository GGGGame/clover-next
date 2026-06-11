module.exports = {
    transaction: {
        $id: 'transaction',
        type: 'object',
        properties: {
            description: { type: 'string', maxLength: 255, isNotEmpty: true },
            amount: { type: 'number', minimum: 0.01 },
            type: { type: 'string', enum: ["EXPENSE", "INCOME"] },
            date: { type: 'string', format: 'date-time' },
            category: { type: 'string', maxLength: 100, isNotEmpty: true },
            user: { $ref: "user" }
        },
        additionalProperties: false,
        required: ["description", "amount", "type", "date"],
    },
    transactionPatch: {
        $id: 'transactionPatch',
        type: 'object',
        properties: {
            description: { type: 'string', isNotEmpty: true, maxLength: 255 },
            amount: { type: 'number', minimum: 0.01 },
            type: { type: 'string', enum: ['EXPENSE', 'INCOME'] },
            date: { type: 'string', format: 'date-time' },
            category: { type: 'string', maxLength: 100 }
        },
        additionalProperties: false
    }
}