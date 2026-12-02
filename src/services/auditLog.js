function createAuditLog({ auditRepository, limits, clock = () => new Date() }) {
  async function record(actor, action, details) {
    await auditRepository.record({ actor, action, details, at: clock() });
  }

  async function recent() {
    return auditRepository.recent(limits.auditLogSize);
  }

  return { record, recent };
}

module.exports = { createAuditLog };
