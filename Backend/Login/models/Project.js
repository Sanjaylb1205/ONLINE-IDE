const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        trim: true,
        default: ""
    },
    language: {
        type: String,
        required: false,
    },
    code: {
        type: String,
        required: false,
    },
    folderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Folder',
        default: null
    },
    status: {
        type: String,
        enum: ['ACTIVE', 'ARCHIVED'],
        default: 'ACTIVE'
    },
    isWorkspace: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);
