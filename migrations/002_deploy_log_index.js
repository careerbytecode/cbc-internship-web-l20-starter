// 002: an index so "the last good release" is found fast. Additive: it never drops or changes data.
module.exports = { up(db) { db.indexes.deploy_log_at = { table: 'deploy_log', field: 'at' }; } };
