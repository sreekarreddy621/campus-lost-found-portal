const fs = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');

const bucketName = 'campusfindImages';
const uploadsDirectory = path.join(__dirname, '../../uploads');
const storageMode = process.env.IMAGE_STORAGE || (process.env.NODE_ENV === 'production' ? 'gridfs' : 'local');

if (!['local', 'gridfs'].includes(storageMode)) {
  throw new Error('IMAGE_STORAGE must be either local or gridfs');
}

function isGridFS() {
  return storageMode === 'gridfs';
}

function getBucket() {
  if (!mongoose.connection.db) throw new Error('MongoDB is not connected');
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName });
}

function saveImage(file) {
  if (!file) return Promise.resolve('');
  if (!isGridFS()) return Promise.resolve(`/uploads/${path.basename(file.filename)}`);

  const id = new mongoose.Types.ObjectId();
  return new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStreamWithId(id, path.basename(file.originalname), {
      contentType: file.mimetype,
      metadata: { application: 'CampusFind' }
    });
    stream.once('error', reject);
    stream.once('finish', () => resolve(`/api/images/${id.toString()}`));
    stream.end(file.buffer);
  });
}

async function deleteImage(imageUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl) return;

  if (imageUrl.startsWith('/api/images/')) {
    const idValue = imageUrl.slice('/api/images/'.length).split(/[?#]/, 1)[0];
    if (!mongoose.Types.ObjectId.isValid(idValue)) return;
    const bucket = getBucket();
    const id = new mongoose.Types.ObjectId(idValue);
    const file = await bucket.find({ _id: id }).limit(1).next();
    if (file) await bucket.delete(id);
    return;
  }

  if (imageUrl.startsWith('/uploads/')) {
    const filename = path.basename(imageUrl.slice('/uploads/'.length));
    if (!/^[\w.-]+\.(?:jpg|png|webp)$/i.test(filename)) return;
    try {
      await fs.unlink(path.join(uploadsDirectory, filename));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}

module.exports = { deleteImage, getBucket, isGridFS, saveImage };
