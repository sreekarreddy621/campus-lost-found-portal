const router = require('express').Router();
const mongoose = require('mongoose');
const { getBucket } = require('../utils/imageStorage');

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).end();
    const id = new mongoose.Types.ObjectId(req.params.id);
    const file = await getBucket().find({ _id: id }).limit(1).next();
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.contentType)) return res.status(404).end();

    res.set({
      'Content-Type': file.contentType,
      'Content-Length': String(file.length),
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff'
    });
    const stream = getBucket().openDownloadStream(id);
    stream.once('error', error => {
      if (!res.headersSent) next(error);
      else res.destroy(error);
    });
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
