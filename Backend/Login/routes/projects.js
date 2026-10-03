const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const ProjectFile = require('../models/ProjectFile');
const ProjectMember = require('../models/ProjectMember');
const { verifyAuth } = require('../middlewares/auth');
const { rateLimit } = require('../middlewares/rateLimit');
const { checkAndConnectDB } = require('../config/db');
const mongoose = require('mongoose');

router.use(rateLimit, verifyAuth);
router.use(async (req, res, next) => {
    try {
        await checkAndConnectDB();
        next();
    } catch (err) {
        console.error('DB connect error in projects route:', err);
        res.status(500).json({ msg: 'Database connection failed' });
    }
});

// Get all projects for user
router.get('/', async (req, res) => {
    try {
        const folderId = req.query.folderId || null;
        
        // Find projects where user is owner (userId) OR user is a member
        const memberships = await ProjectMember.find({ userId: req.user._id });
        const memberProjectIds = memberships.map(m => m.projectId);

        const query = {
            $or: [
                { userId: req.user._id },
                { _id: { $in: memberProjectIds } }
            ]
        };

        if (folderId) {
            query.folderId = folderId;
        } else if (req.query.folderId === 'null' || req.query.folderId === '') {
             query.folderId = null;
        }
        
        const projects = await Project.find(query).sort({ updatedAt: -1 });
        
        // Populate members for each project
        const projectsWithMembers = await Promise.all(projects.map(async (project) => {
            const members = await ProjectMember.find({ projectId: project._id }).populate('userId', 'username email');
            return { ...project.toObject(), members };
        }));

        res.json(projectsWithMembers);
    } catch (err) {
        console.error("Error fetching projects:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// Get a single project
router.get('/:id', async (req, res) => {
    try {
        // Check if user is owner or member
        const isOwner = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        const isMember = await ProjectMember.findOne({ projectId: req.params.id, userId: req.user._id });
        
        if (!isOwner && !isMember) {
            return res.status(404).json({ msg: 'Project not found' });
        }

        const project = isOwner || await Project.findById(req.params.id);
        const members = await ProjectMember.find({ projectId: project._id }).populate('userId', 'username email');
        const files = await ProjectFile.find({ projectId: project._id });

        res.json({ ...project.toObject(), members, files });
    } catch (err) {
        console.error("Error fetching project:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// Create a new project
router.post('/', async (req, res) => {
    let { title, language, code, folderId, description, isWorkspace } = req.body;
    
    if (!title) {
        return res.status(400).json({ msg: 'Please provide a title' });
    }

    if (folderId === 'null' || folderId === '') {
        folderId = null;
    }

    try {
        const project = new Project({
            userId: req.user._id,
            title,
            description: description || "",
            language: language || "text",
            code: code || "",
            folderId: folderId || null,
            isWorkspace: isWorkspace !== undefined ? isWorkspace : true
        });
        await project.save();

        // Automatically add owner as a member
        const member = new ProjectMember({
            projectId: project._id,
            userId: req.user._id,
            role: 'OWNER'
        });
        await member.save();

        // If code and language are provided (legacy or default file), create a default ProjectFile
        if (code && language) {
            let extension = '.txt';
            if (language === 'javascript') extension = '.js';
            else if (language === 'python') extension = '.py';
            else if (language === 'java') extension = '.java';
            else if (language === 'cpp') extension = '.cpp';
            else if (language === 'c') extension = '.c';
            else if (language === 'html') extension = '.html';

            const file = new ProjectFile({
                projectId: project._id,
                name: `main${extension}`,
                path: '/',
                content: code,
                language: language
            });
            await file.save();
        }

        res.status(201).json(project);
    } catch (err) {
        console.error("Error saving project:", err);
        res.status(500).json({ msg: 'Server error', details: err.message });
    }
});

// Update a project
router.put('/:id', async (req, res) => {
    let { title, language, code, folderId, description, status } = req.body;
    try {
        // Only owner or ADMIN can update project metadata
        const project = await Project.findOne({ _id: req.params.id });
        if (!project) return res.status(404).json({ msg: 'Project not found' });
        
        const isOwner = project.userId.toString() === req.user._id.toString();
        const member = await ProjectMember.findOne({ projectId: req.params.id, userId: req.user._id });
        const canEdit = isOwner || (member && (member.role === 'ADMIN' || member.role === 'EDITOR'));

        if (!canEdit) {
            return res.status(403).json({ msg: 'Not authorized to edit this project' });
        }

        if (title) project.title = title;
        if (language) project.language = language;
        if (code) project.code = code;
        if (description !== undefined) project.description = description;
        if (status) project.status = status;
        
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

// Archive a project
router.put('/:id/archive', async (req, res) => {
    try {
        const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        if (!project) return res.status(404).json({ msg: 'Project not found' });
        
        project.status = project.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED';
        await project.save();
        res.json(project);
    } catch (err) {
        console.error("Error archiving project:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// Duplicate a project
router.post('/:id/duplicate', async (req, res) => {
    try {
        const originalProject = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        if (!originalProject) return res.status(404).json({ msg: 'Project not found' });

        const newProject = new Project({
            userId: req.user._id,
            title: `${originalProject.title} (Copy)`,
            description: originalProject.description,
            language: originalProject.language,
            code: originalProject.code,
            folderId: originalProject.folderId,
            status: 'ACTIVE',
            isWorkspace: originalProject.isWorkspace
        });
        await newProject.save();

        const member = new ProjectMember({
            projectId: newProject._id,
            userId: req.user._id,
            role: 'OWNER'
        });
        await member.save();

        const originalFiles = await ProjectFile.find({ projectId: originalProject._id });
        for (const file of originalFiles) {
            const newFile = new ProjectFile({
                projectId: newProject._id,
                name: file.name,
                path: file.path,
                content: file.content,
                language: file.language,
                isFolder: file.isFolder
            });
            await newFile.save();
        }

        res.status(201).json(newProject);
    } catch (err) {
        console.error("Error duplicating project:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// Delete a project
router.delete('/:id', async (req, res) => {
    try {
        // Only owner can delete
        const project = await Project.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!project) return res.status(404).json({ msg: 'Project not found or unauthorized' });
        
        // Clean up associated files and members
        await ProjectFile.deleteMany({ projectId: req.params.id });
        await ProjectMember.deleteMany({ projectId: req.params.id });

        res.json({ msg: 'Project removed' });
    } catch (err) {
        console.error("Error deleting project:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// --- File Management Endpoints ---
router.post('/:id/files', async (req, res) => {
    const { name, path, content, language, isFolder } = req.body;
    try {
        // Check permissions
        const isOwner = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        const member = await ProjectMember.findOne({ projectId: req.params.id, userId: req.user._id });
        if (!isOwner && (!member || (member.role !== 'ADMIN' && member.role !== 'EDITOR'))) {
             return res.status(403).json({ msg: 'Not authorized' });
        }

        const file = new ProjectFile({
            projectId: req.params.id,
            name,
            path: path || '/',
            content: content || '',
            language: language || 'text',
            isFolder: isFolder || false
        });
        await file.save();
        res.status(201).json(file);
    } catch (err) {
        console.error("Error creating file:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

router.put('/:id/files/:fileId', async (req, res) => {
    const { name, path, content, language } = req.body;
    try {
        // Check permissions
        const isOwner = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        const member = await ProjectMember.findOne({ projectId: req.params.id, userId: req.user._id });
        if (!isOwner && (!member || (member.role !== 'ADMIN' && member.role !== 'EDITOR'))) {
             return res.status(403).json({ msg: 'Not authorized' });
        }

        const file = await ProjectFile.findOne({ _id: req.params.fileId, projectId: req.params.id });
        if (!file) return res.status(404).json({ msg: 'File not found' });

        if (name) file.name = name;
        if (path) file.path = path;
        if (content !== undefined) file.content = content;
        if (language) file.language = language;

        await file.save();
        res.json(file);
    } catch (err) {
        console.error("Error updating file:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

router.delete('/:id/files/:fileId', async (req, res) => {
    try {
        // Check permissions
        const isOwner = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        const member = await ProjectMember.findOne({ projectId: req.params.id, userId: req.user._id });
        if (!isOwner && (!member || (member.role !== 'ADMIN' && member.role !== 'EDITOR'))) {
             return res.status(403).json({ msg: 'Not authorized' });
        }

        const file = await ProjectFile.findOneAndDelete({ _id: req.params.fileId, projectId: req.params.id });
        if (!file) return res.status(404).json({ msg: 'File not found' });

        res.json({ msg: 'File deleted' });
    } catch (err) {
        console.error("Error deleting file:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// --- Member Management Endpoints ---
router.post('/:id/members', async (req, res) => {
    const { userId, role } = req.body;
    try {
        // Only owner or ADMIN can add members
        const isOwner = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        const member = await ProjectMember.findOne({ projectId: req.params.id, userId: req.user._id });
        
        if (!isOwner && (!member || member.role !== 'ADMIN')) {
             return res.status(403).json({ msg: 'Not authorized to add members' });
        }

        // Check if already a member
        const existingMember = await ProjectMember.findOne({ projectId: req.params.id, userId });
        if (existingMember) {
            return res.status(400).json({ msg: 'User is already a member' });
        }

        const newMember = new ProjectMember({
            projectId: req.params.id,
            userId,
            role: role || 'VIEWER'
        });
        await newMember.save();
        
        const populatedMember = await ProjectMember.findById(newMember._id).populate('userId', 'username email');
        res.status(201).json(populatedMember);
    } catch (err) {
        console.error("Error adding member:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

router.delete('/:id/members/:memberId', async (req, res) => {
    try {
        // Only owner or ADMIN can remove members
        const isOwner = await Project.findOne({ _id: req.params.id, userId: req.user._id });
        const currentMember = await ProjectMember.findOne({ projectId: req.params.id, userId: req.user._id });
        
        const memberToRemove = await ProjectMember.findOne({ _id: req.params.memberId, projectId: req.params.id });
        if (!memberToRemove) return res.status(404).json({ msg: 'Member not found' });

        // Cannot remove OWNER
        if (memberToRemove.role === 'OWNER') {
            return res.status(400).json({ msg: 'Cannot remove the owner of the project' });
        }

        if (!isOwner && (!currentMember || currentMember.role !== 'ADMIN')) {
             return res.status(403).json({ msg: 'Not authorized to remove members' });
        }

        await ProjectMember.findByIdAndDelete(req.params.memberId);
        res.json({ msg: 'Member removed' });
    } catch (err) {
        console.error("Error removing member:", err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
