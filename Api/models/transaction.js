const mongoose = require("mongoose");
const softDelete = require("../helpers/softDelete");
const dbFields = require("../helpers/dbFields");

const { Schema } = mongoose;

const schema = Schema(
    {
        description: {
            type: String,
            required: true,
            maxlength: 255,
            trim: true
        },
        amount: {
            type: Number,
            required: true,
            min: 0.01
        },
        type: {
            type: String,
            required: true,
            enum: ["EXPENSE", "INCOME"]
        },
        date: {
            type: Date,
            required: true,
            default: Date.now
        },
        category: {
            type: String,
            maxlength: 100,
            trim: true
        },
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        }
    },
    {
        timestamps: true
    }
);

schema.plugin(softDelete);

schema.plugin(dbFields, {
    fields: {
        public: ["_id", "description", "amount", "type", "date", "category", "user"],
        listing: ["_id", "description", "amount", "type", "date", "category", "user", "createdAt", "updatedAt"],
        profile: ["_id", "description", "amount", "type", "date", "category", "user", "createdAt", "updatedAt"],
        cp: ["_id", "description", "amount", "type", "date", "category", "user", "createdAt", "updatedAt"],
    }
});

module.exports = mongoose.models.Transaction ||
    mongoose.model("Transaction", schema);