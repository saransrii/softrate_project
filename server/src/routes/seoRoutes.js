const express = require('express');
const seoController = require('../controllers/seoController');

const router = express.Router();

router.get('/sitemap.xml', seoController.getSitemapXml);
router.get('/robots.txt', seoController.getRobotsTxt);

module.exports = router;
