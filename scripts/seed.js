const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  // Create a test link
  const link = await prisma.link.create({
    data: {
      slug: 'test-link',
      defaultTargetUrl: 'https://example.com',
      safeFallbackUrl: 'https://safe.example.com',
      countryRules: JSON.stringify([
        { countryCode: 'US', targetUrl: 'https://us.example.com' },
        { countryCode: 'IT', targetUrl: 'https://it.example.com' }
      ]),
      blockedCountries: JSON.stringify(['NL', 'SE']),
      vpnFilterCountries: JSON.stringify(['US'])
    }
  })
  
  console.log('Created test link:', link)
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })