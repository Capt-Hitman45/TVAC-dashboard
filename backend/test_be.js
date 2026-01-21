const { MongoClient } = require('mongodb');

async function testMongoDB() {
  const uri = 'mongodb://localhost:27017';
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('✅ Connected to MongoDB successfully!');

    // List all databases
    const adminDb = client.db().admin();
    const databases = await adminDb.listDatabases();
    
    console.log('\n📊 Available databases:');
    databases.databases.forEach(db => {
      if (!['admin', 'local', 'config'].includes(db.name)) {
        console.log(`  - ${db.name} (size: ${db.sizeOnDisk} bytes)`);
      }
    });

    // Test with a specific database
    const testDbName = databases.databases.find(db => 
      !['admin', 'local', 'config'].includes(db.name)
    )?.name;

    if (testDbName) {
      console.log(`\n🔍 Testing collections in database: ${testDbName}`);
      const db = client.db(testDbName);
      const collections = await db.listCollections().toArray();
      
      console.log(`Collections in ${testDbName}:`);
      collections.forEach(col => {
        console.log(`  - ${col.name}`);
      });
    } else {
      console.log('\n⚠️ No user databases found');
    }

  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
  } finally {
    await client.close();
  }
}

testMongoDB();