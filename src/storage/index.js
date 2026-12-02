const { createDiskStorage } = require('./diskStorage');
const { createSupabaseStorage } = require('./supabaseStorage');

function createStorage(config, fetchFn = fetch) {
  if (config.supabase !== null) {
    return createSupabaseStorage({ ...config.supabase, fetchFn });
  }
  return createDiskStorage(config.uploadDir);
}

module.exports = { createStorage };
