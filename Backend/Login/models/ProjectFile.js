const mongoose = require('mongoose');

const projectFileSchema = new mongoose.Schema({
    projectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    path: {
        type: String,
        default: '/'
    },
    content: {
        type: String,
        default: ''
    },
    language: {
        type: String,
        required: true
    },
    isFolder: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

module.exports = mongoose.model('ProjectFile', projectFileSchema);
