import mongoose from 'mongoose'

export async function connectDB() {
  const uri = process.env.MONGODB_URI

  if (!uri || uri.includes('your-connection-string') || uri.includes('username:password')) {
    console.warn('⚠ MONGODB_URI not configured — skipping database connection')
    return
  }

  try {
    await mongoose.connect(uri)
    console.log('✓ MongoDB connected')
  } catch (err) {
    console.error('✗ MongoDB connection failed:', err.message)
    process.exit(1)
  }
}
