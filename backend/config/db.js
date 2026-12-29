import mongoose from 'mongoose'

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexora_store'
  try {
    const conn = await mongoose.connect(uri, {
      autoIndex: true,
    })
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`)
    // Drop legacy unique index (product_1_user_1) on reviews so users can review the same product per order
    try {
      const reviewsColl = conn.connection.collection('reviews')
      const indexes = await reviewsColl.indexes()
      if (indexes.some((idx) => idx.name === 'product_1_user_1')) {
        await reviewsColl.dropIndex('product_1_user_1')
        console.log('[MongoDB] Migrated reviews index: dropped legacy product_1_user_1')
      }
    } catch {
      // Collection may not exist yet or index already dropped
    }
    return conn
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`)
    process.exit(1)
  }
}
