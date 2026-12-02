import { MongoClient } from 'mongodb';

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGO_DB_NAME || 'AdminRHN';

const client = new MongoClient(uri);
let mongoDb;

export async function conectarMongo() {
  if (!mongoDb) {
    await client.connect();
    mongoDb = client.db(dbName);
  }
  return mongoDb;
}

export function getMongoDb() {
  if (!mongoDb) {
    throw new Error('MongoDB no está inicializado');
  }
  return mongoDb;
}