const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const { verifyAuth } = require('../middlewares/auth');
const { rateLimit } = require('../middlewares/rateLimit');

router.use(rateLimit, verifyAuth);

router.get('/', async (req, res) => {
    try {
        const folderId = req.query.folderId || null;
        const projects = await Project.find({ userId: req.user._id, folderId }).sort({ updatedAt: -1 });
        res.json(projects);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        if (!project) return res.status(404).json({ msg: 'Project not found' });
        res.json(project);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

router.post('/', async (req, res) => {
    let { title, language, code, folderId } = req.body;
    if (!title || !language || !code) {
        return res.status(400).json({ msg: 'Please provide title, language, and code' });
    }

    if (folderId === 'null' || folderId === '') {
        folderId = null;
    }

    try {
        const project = new Project({
            userId: req.user._id,
            title,
            language,
            code,
            folderId: folderId || null
        });
        await project.save();
        res.status(201).json(project);
    } catch (err) {
        console.error("Error saving project:", err);
        res.status(500).json({ msg: 'Server error', details: err.message });
    }
});

router.put('/:id', async (req, res) => {
    let { title, language, code, folderId } = req.body;
    try {
        let project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        if (!project) return res.status(404).json({ msg: 'Project not found' });

        if (title) project.title = title;
        if (language) project.language = language;
        if (code) project.code = code;
        
        if (folderId !== undefined) {
            project.folderId = (folderId === 'null' || folderId === '') ? null : folderId;
        }

        await project.save();
        res.json(project);
    } catch (err) {
        console.error("Error updating project:", err);
        res.status(500).json({ msg: 'Server error', details: err.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const project = await Project.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!project) return res.status(404).json({ msg: 'Project not found' });
        res.json({ msg: 'Project removed' });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
