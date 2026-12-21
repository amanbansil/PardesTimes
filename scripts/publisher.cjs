const fs=require('node:fs');
const crypto=require('node:crypto');
const config=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
const password=crypto.randomBytes(24).toString('base64url');
const verifier=crypto.createHash('sha256').update('publisher:'+password).digest('hex');
fs.writeFileSync('backup-hostinger/Publisher login.txt',
  'https://preview.pardestimes.pages.dev/admin/\nUsername: publisher\nPassword: '+password+'\n',
  {mode:0o600,flag:'wx'});
config.vars={PUBLISHER_HASH:verifier};
config.env={preview:{vars:{PUBLISHER_HASH:verifier},r2_buckets:config.r2_buckets}};
fs.writeFileSync('wrangler.jsonc',JSON.stringify(config,null,2)+'\n');
