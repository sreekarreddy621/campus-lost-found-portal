const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { deleteImage, isGridFS, saveImage } = require('../utils/imageStorage');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { protect } = require('../middleware/auth');
const storage = isGridFS() ? multer.memoryStorage() : multer.diskStorage({ destination: (_req, _file, cb) => cb(null, path.join(__dirname, '../../uploads')), filename: (_req, file, cb) => { const extension = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[file.mimetype]; cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${extension}`); } });
const upload = multer({ storage, limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 12, fieldSize: 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  if (!['image/jpeg','image/png','image/webp'].includes(file.mimetype)) { const error = new Error('Only JPEG, PNG and WebP images are allowed'); error.status = 400; return cb(error); }
  cb(null, true);
} });
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
router.post('/duplicates', protect, async (req, res, next) => {
  try {
    const { title, category, location } = req.body;
    if (![title, category, location].every(value => typeof value === 'string' && value.trim())) return res.status(400).json({ success: false, message: 'Item name, category and location are required' });
    const matches = await Item.find({
      status: 'open', category: category.trim(),
      title: { $regex: escapeRegex(title.trim()), $options: 'i' },
      location: { $regex: escapeRegex(location.trim()), $options: 'i' }
    }).select('title type category location date').limit(5).lean();
    res.json({ success: true, matches });
  } catch (e) { next(e); }
});
router.get('/', async (req, res, next) => {
  try {
    const { q, type, category, location, sort = 'newest', page = 1, limit = 12 } = req.query;
    const filter = { status: { $in: ['open','claimed'] } };
    if (type) filter.type = type; if (category) filter.category = category;
    if (typeof location === 'string' && location.trim()) filter.location = { $regex: escapeRegex(location.trim().slice(0, 100)), $options: 'i' };
    if (typeof q === 'string' && q.trim()) {
      const query = escapeRegex(q.trim().slice(0, 100));
      filter.$or = ['title','description','location'].map(k => ({ [k]: { $regex: query, $options: 'i' } }));
    }
    const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 50);
    const items = await Item.find(filter).populate('reportedBy','name').sort(sort === 'oldest' ? { date: 1 } : { createdAt: -1 }).limit(safeLimit).skip((Math.max(Number(page)||1,1)-1)*safeLimit);
    res.json({ success: true, count: items.length, items });
  } catch (e) { next(e); }
});
router.get('/mine', protect, async (req, res, next) => { try { const items = await Item.find({ reportedBy: req.user.id }).sort({ createdAt: -1 }); res.json({ success: true, items }); } catch(e) { next(e); } });
router.post('/', protect, upload.single('image'), async (req, res, next) => {
  let imageUrl = '';
  try {
    const { title, type, category, description, location, date } = req.body;
    if (![title, type, category, description, location, date].every(value => typeof value === 'string' && value.trim())) return res.status(400).json({ success: false, message: 'Please complete all required fields' });
    if (!['lost', 'found'].includes(type)) return res.status(400).json({ success: false, message: 'Listing type must be lost or found' });
    imageUrl = await saveImage(req.file);
    const item = await Item.create({ title: title.trim(), type, category, description: description.trim(), location: location.trim(), date, image: imageUrl, reportedBy: req.user.id });
    res.status(201).json({ success: true, item });
  } catch(e) {
    if (imageUrl) await deleteImage(imageUrl).catch(() => {});
    else if (req.file?.path) require('fs/promises').unlink(req.file.path).catch(() => {});
    next(e);
  }
});
router.get('/:id', async (req, res, next) => { try { const item = await Item.findById(req.params.id).populate('reportedBy','name'); if (!item) return res.status(404).json({ success:false, message:'Item not found' }); res.json({ success:true, item }); } catch(e) { next(e); } });
router.patch('/:id', protect, async (req, res, next) => {
  try { const item = await Item.findById(req.params.id); if (!item) return res.status(404).json({ success:false,message:'Item not found' }); if (String(item.reportedBy) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ success:false,message:'You cannot edit this listing' });
    const allowed = req.user.role === 'admin' ? ['title','type','category','description','location','date','status'] : ['title','category','description','location','date','status'];
    allowed.forEach(k => { if (req.body[k] !== undefined) item[k] = req.body[k]; }); await item.save(); res.json({ success:true,item });
  } catch(e) { next(e); }
});
router.delete('/:id', protect, async (req,res,next) => { try { const item=await Item.findById(req.params.id); if(!item) return res.status(404).json({success:false,message:'Item not found'}); if(String(item.reportedBy)!==req.user.id && req.user.role!=='admin') return res.status(403).json({success:false,message:'You cannot delete this listing'}); await Claim.deleteMany({item:item.id}); await item.deleteOne(); await deleteImage(item.image); res.json({success:true,message:'Listing deleted'}); } catch(e){next(e);} });
module.exports = router;
