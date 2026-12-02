const express = require('express');
const publicController = require('../controllers/publicController');

const router = express.Router();

router.get('/posts', publicController.getPublishedPosts);
router.get('/posts/trending', publicController.getTrendingPosts);
router.get('/posts/:slug', publicController.getPostBySlug);
router.get('/categories', publicController.getCategories);
router.get('/tags', publicController.getTags);
router.get('/authors/:slug', publicController.getAuthorBySlug);

module.exports = router;
