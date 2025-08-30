const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('changeme123', 10)
  
  const user = await prisma.user.create({
    data: {
      username: 'admin',
      passwordHash: hashedPassword
    }
  })
  
  console.log('Created admin user:', user.username)
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })