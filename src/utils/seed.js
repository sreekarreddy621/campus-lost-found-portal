require('dotenv').config();
const mongoose=require('mongoose');const bcrypt=require('bcryptjs');const User=require('../models/User');const Item=require('../models/Item');
const samples=[
['Black wireless headphones','lost','Electronics','Black over-ear headphones, possibly left in the study area.','Central Library','2026-11-20'],
['Blue water bottle','found','Other','Blue stainless-steel bottle with a small sticker.','Cafeteria','2026-11-21'],
['Engineering mathematics notebook','lost','Books & Notes','A ruled notebook with lecture notes inside.','Academic Block A','2026-11-19'],
['Student ID card','found','ID Cards','Student identity card found near the entrance.','Main Gate','2026-11-22'],
['Set of two keys','found','Keys','Two silver keys attached to a round keyring.','Parking Area','2026-11-18'],
['Grey laptop backpack','lost','Bags','Grey backpack with a laptop compartment.','Computer Lab 2','2026-11-23'],
['Black wrist watch','lost','Accessories','Black digital wrist watch with a rubber strap.','Sports Complex','2026-11-17'],
['Green hoodie','found','Clothing','Green hoodie left on a classroom chair.','Block B, Room 204','2026-11-24'],
['USB flash drive','found','Electronics','Small 32GB USB drive.','Computer Lab 1','2026-11-25'],
['Chemistry practical record','lost','Books & Notes','Practical record book with a blue cover.','Science Block','2026-11-26']
];
(async()=>{try{
  if(process.env.NODE_ENV==='production')throw new Error('Seeding is disabled in production.');
  if(!process.env.MONGODB_URI)throw new Error('MONGODB_URI is required.');
  if(/^mongodb(?:\+srv)?:\/\//i.test(process.env.MONGODB_URI)&&!/(localhost|127\.0\.0\.1)/i.test(process.env.MONGODB_URI)&&process.env.ALLOW_REMOTE_SEED!=='true')throw new Error('Remote database seeding is disabled. Set ALLOW_REMOTE_SEED=true only when you intend to seed that database.');
  if(!process.env.ADMIN_PASSWORD||process.env.ADMIN_PASSWORD.length<12)throw new Error('Set ADMIN_PASSWORD to a unique password of at least 12 characters in your local environment.');
  if(!process.env.DEMO_PASSWORD||process.env.DEMO_PASSWORD.length<12)throw new Error('Set DEMO_PASSWORD to a unique password of at least 12 characters in your local environment.');
  await mongoose.connect(process.env.MONGODB_URI);
  const email=(process.env.ADMIN_EMAIL||'').trim().toLowerCase();
  if(!email)throw new Error('Set ADMIN_EMAIL before seeding.');
  let admin=await User.findOne({email});if(!admin)admin=await User.create({name:'Portal Administrator',email,password:await bcrypt.hash(process.env.ADMIN_PASSWORD,12),role:'admin'});
  let demo=await User.findOne({email:'student.demo@campus.edu'});if(!demo)demo=await User.create({name:'Demo Student',email:'student.demo@campus.edu',password:await bcrypt.hash(process.env.DEMO_PASSWORD,12)});
  if(await Item.countDocuments()===0)await Item.insertMany(samples.map((x)=>({title:x[0],type:x[1],category:x[2],description:x[3],location:x[4],date:new Date(x[5]),reportedBy:demo._id})));
  console.log('Seed complete. Admin account:',email,'Demo student: student.demo@campus.edu. Passwords were read from your local environment.');
}catch(e){console.error(e.message);process.exitCode=1;}finally{if(mongoose.connection.readyState)await mongoose.disconnect();}})();
