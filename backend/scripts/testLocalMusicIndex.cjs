// Isolated integration test. Never uses the application's database URI.
const mongoose = require("mongoose");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { migrateMusicTextIndex } = require("./migrateMusicTextIndex");
async function test() {
  const conn = await mongoose.createConnection("mongodb://127.0.0.1:27841/ruvibe_test_" + randomUUID().replaceAll("-", ""), {serverSelectionTimeoutMS:3000}).asPromise();
  const c = conn.db.collection("musics");
  try {
    await c.createIndex({title:"text", genre:"text"});
    await c.createIndex({source:1,providerTrackId:1}, {unique:true});
    const write = language => c.findOneAndUpdate({source:"jiosaavn",providerTrackId:language},{$set:{language,title:"Test "+language,genre:"Pop"}},{upsert:true});
    await assert.rejects(write("Hindi"), /language override unsupported/i);
    assert.equal((await migrateMusicTextIndex(c)).action, "would_migrate");
    await assert.rejects(write("Punjabi"), /language override unsupported/i);
    assert.equal((await migrateMusicTextIndex(c,{execute:true})).action, "migrated");
    for (const lang of ["Hindi","Punjabi","Unknown","English"]) await write(lang);
    assert.equal(await c.countDocuments(),4);
    assert.equal((await migrateMusicTextIndex(c,{execute:true})).action,"noop");
    assert.equal(await c.countDocuments({$text:{$search:"Test"}}),4);
    assert.ok((await c.indexes()).some(i=>i.unique && i.key.providerTrackId));
    console.log("PASS: conflict, dry-run, migration, multilingual writes, text search, unrelated index and repeat run");
  } finally {
    await c.drop().finally(() => conn.close());
  }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
