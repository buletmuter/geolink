const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

console.log('PrismaClient created')
console.log('Available models:', Object.keys(prisma))

async function test() {
  try {
    // Test database connection
    const count = await prisma.link.count()
    console.log('Link count:', count)
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

test()