const mongoose = require('mongoose');

const sharedCodeSchema = new mongoose.Schema(
	{
		shareId: {
			type: String,
			required: true,
			unique: true,
			index: true,
			trim: true,
		},
		code: {
			type: String,
			required: true,
		},
		language: {
			type: String,
			required: true,
			trim: true,
			lowercase: true,
		},
		languageName: {
			type: String,
			default: '',
			trim: true,
		},
		filename: {
			type: String,
			required: true,
			trim: true,
			maxlength: 200,
		},
		title: {
			type: String,
			required: true,
			trim: true,
			maxlength: 200,
		},
		createdBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			default: null,
		},
		expiresAt: {
			type: Date,
			default: null,
		},
	},
	{
		timestamps: true,
	}
);

module.exports = mongoose.models.SharedCode || mongoose.model('SharedCode', sharedCodeSchema);
