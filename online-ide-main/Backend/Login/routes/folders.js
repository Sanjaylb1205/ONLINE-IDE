const express = require('express');
const router = express.Router();
const Folder = require('../models/Folder');
const { verifyAuth } = require('../middlewares/auth');
const { rateLimit } = require('../middlewares/rateLimit');

router.use(rateLimit, verifyAuth);

// Get folders by parentId
router.get('/', async (req, res) => {
    try {
        const parentId = req.query.parentId || null;
        const folders = await Folder.find({ userId: req.user._id, parentId }).sort({ name: 1 });
        res.json(folders);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

// Create a new folder
router.post('/', async (req, res) => {
    const { name, parentId } = req.body;
    if (!name) return res.status(400).json({ msg: 'Please provide folder name' });

    try {
        const folder = new Folder({
            userId: req.user._id,
            name,
            parentId: parentId || null
        });
        await folder.save();
        res.status(201).json(folder);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

// Rename folder
router.put('/:id', async (req, res) => {
    const { name } = req.body;
    try {
        let folder = await Folder.findOne({ _id: req.params.id, userId: req.user._id });
        if (!folder) return res.status(404).json({ msg: 'Folder not found' });

        if (name) folder.name = name;
        await folder.save();
        res.json(folder);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

// Delete folder (must be empty or we cascade delete. For now, simple delete)
router.delete('/:id', async (req, res) => {
    try {
        const folder = await Folder.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!folder) return res.status(404).json({ msg: 'Folder not found' });
        // NOTE: In a real system, you might want to delete all sub-folders and projects inside.
        res.json({ msg: 'Folder removed' });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
