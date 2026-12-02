const { assertSafeName } = require('./safeName');

// Uploads to a public Supabase Storage bucket over its REST API, so photos survive redeploys.
function createSupabaseStorage({ url, serviceKey, bucket, fetchFn = fetch }) {
  async function save(name, buffer, mimeType) {
    assertSafeName(name);
    const response = await fetchFn(`${url}/storage/v1/object/${bucket}/${name}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': mimeType,
        'x-upsert': 'false',
      },
      body: buffer,
    });
    if (!response.ok) {
      throw new Error(`Photo storage refused the upload (HTTP ${response.status})`);
    }
    return `${url}/storage/v1/object/public/${bucket}/${name}`;
  }

  return { save };
}

module.exports = { createSupabaseStorage };
