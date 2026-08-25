const mongoose = require('mongoose');

const projectMemberSchema = new mongoose.Schema({
    projectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    role: {
        type: String,
        enum: ['OWNER', 'ADMIN', 'EDITOR', 'VIEWER'],
        default: 'VIEWER'
    }
}, { timestamps: true });

// Prevent duplicate members per project
projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('ProjectMember', projectMemberSchema);
