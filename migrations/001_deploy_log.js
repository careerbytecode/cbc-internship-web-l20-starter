// 001: a table the app keeps about its own deploys (which release, when). Safe to run once: the runner remembers it.
module.exports = { up(db) { db.tables.deploy_log = db.tables.deploy_log || []; } };
