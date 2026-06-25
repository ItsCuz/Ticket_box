const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

const bucketName = process.env.AWS_S3_BUCKET_NAME || '';
const cloudfrontDomain = process.env.AWS_CLOUDFRONT_DOMAIN || '';

async function uploadFile(filePath, s3Key) {
  const content = fs.readFileSync(filePath, 'utf8');
  
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: s3Key,
    Body: content,
    ContentType: 'image/svg+xml',
  });

  await s3Client.send(command);

  const publicUrl = cloudfrontDomain
    ? `https://${cloudfrontDomain}/${s3Key}`
    : `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${s3Key}`;
    
  console.log(`Uploaded ${filePath} -> ${publicUrl}`);
  return publicUrl;
}

async function main() {
  console.log('Uploading sample SVGs to S3...');
  try {
    const zoneMapUrl = await uploadFile(path.join(__dirname, 'sample-svgs/zone-map.svg'), 'events/sample-zone-map.svg');
    const detailedMapUrl = await uploadFile(path.join(__dirname, 'sample-svgs/detailed-map.svg'), 'events/sample-detailed-map.svg');
    console.log('\n--- URLs for Seed ---');
    console.log(`ZONE_MAP_URL: ${zoneMapUrl}`);
    console.log(`DETAILED_MAP_URL: ${detailedMapUrl}`);
  } catch (error) {
    console.error('Error uploading:', error);
  }
}

main();
