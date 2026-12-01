const dns = require('dns');
const { Pool } = require('pg');

// Supabase hostnames also resolve to IPv6 addresses that our hosts could not reach,
// which made the first connection hang. Preferring IPv4 fixed it.
dns.setDefaultResultOrder('ipv4first');

function createPool(connectionString) {
  if (!connectionString) {
    throw new TypeError('A database connection string is required');
  }
  return new Pool({ connectionString });
}

module.exports = { createPool };
