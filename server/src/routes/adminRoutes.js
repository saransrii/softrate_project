const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { USER_ROLES } = require('../constants');
const { uploadImageMiddleware } = require('../middleware/upload');
const adminPostController = require('../controllers/adminPostController');
const adminTaxonomyController = require('../controllers/adminTaxonomyController');

const router = express.Router();

router.use(requireAuth, requireRole(USER_ROLES.ADMIN, USER_ROLES.EDITOR));

router.get('/stats', adminTaxonomyController.getDashboardStats);

// Posts
router.get('/posts', adminPostController.listAdminPosts);
router.get('/posts/:id', adminPostController.getAdminPostById);
router.post('/posts', adminPostController.createPost);
router.put('/posts/:id', adminPostController.updatePost);
router.patch('/posts/:id/status', adminPostController.updatePostStatus);
router.patch('/posts/:id/featured', adminPostController.toggleFeatured);
router.delete('/posts/:id', adminPostController.deletePost);

// Categories
router.get('/categories', adminTaxonomyController.listCategories);
router.post('/categories', adminTaxonomyController.createCategory);
router.put('/categories/:id', adminTaxonomyController.updateCategory);
router.delete('/categories/:id', adminTaxonomyController.deleteCategory);

// Tags
router.get('/tags', adminTaxonomyController.listTags);
router.post('/tags', adminTaxonomyController.createTag);
router.delete('/tags/:id', adminTaxonomyController.deleteTag);

// Authors
router.get('/authors', adminTaxonomyController.listAuthors);
router.post('/authors', adminTaxonomyController.createAuthor);
router.put('/authors/:id', adminTaxonomyController.updateAuthor);
router.delete('/authors/:id', adminTaxonomyController.deleteAuthor);

// Media
router.get('/media', adminTaxonomyController.listMedia);
router.post('/media/upload', uploadImageMiddleware.single('image'), adminTaxonomyController.uploadMedia);
router.delete('/media/:id', adminTaxonomyController.deleteMedia);

module.exports = router;
