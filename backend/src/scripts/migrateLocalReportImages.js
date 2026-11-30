const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const cloudinary = require('../config/cloudinary');
const env = require('../config/env');
const LostReport = require('../models/LostReport');
const FoundReport = require('../models/FoundReport');

const uploadsDir = path.resolve(__dirname, '../uploads');

const cloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
  env.CLOUDINARY_API_KEY &&
  env.CLOUDINARY_API_SECRET &&
  env.CLOUDINARY_CLOUD_NAME !== 'demo_cloud' &&
  env.CLOUDINARY_CLOUD_NAME !== 'your_cloudinary_cloud_name'
);

function localUploadFileName(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.pathname.includes('/uploads/')) return '';
    return path.basename(decodeURIComponent(parsed.pathname));
  } catch (error) {
    return '';
  }
}

async function migrateModel(Model, label) {
  const reports = await Model.find({ 'images.url': /\/uploads\// });
  let migrated = 0;
  let missing = 0;

  for (const report of reports) {
    for (let index = 0; index < report.images.length; index += 1) {
      const image = report.images[index];
      const fileName = localUploadFileName(image.url);
      if (!fileName) continue;

      const filePath = path.resolve(uploadsDir, fileName);
      if (!filePath.startsWith(`${uploadsDir}${path.sep}`) || !fs.existsSync(filePath)) {
        missing += 1;
        console.warn(`[${label}] Source file unavailable for report ${report._id}.`);
        continue;
      }

      const result = await cloudinary.uploader.upload(filePath, {
        folder: 'fikrnot/reports',
        resource_type: 'image'
      });

      report.images[index].url = result.secure_url;
      report.images[index].publicId = result.public_id;
      await report.save();
      migrated += 1;
    }
  }

  return { label, migrated, missing };
}

async function main() {
  if (!cloudinaryConfigured) {
    throw new Error('Cloudinary credentials are required to migrate local report images.');
  }

  await mongoose.connect(env.MONGODB_URI);
  const results = [];
  results.push(await migrateModel(LostReport, 'Lost'));
  results.push(await migrateModel(FoundReport, 'Found'));

  for (const result of results) {
    console.log(
      `${result.label} reports: migrated ${result.migrated}; source files unavailable ${result.missing}.`
    );
  }
}

main()
  .catch((error) => {
    console.error(`Image migration failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
