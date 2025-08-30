const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const BASE_URL = 'http://localhost:3000'

async function testRedirect() {
  console.log('\n📍 Testing Redirect System...')
  
  // Test redirect endpoint
  const response = await fetch(`${BASE_URL}/l/test-link`, {
    redirect: 'manual'
  })
  
  if (response.status === 302) {
    console.log('✅ Redirect working - Status:', response.status)
    console.log('   Target:', response.headers.get('location'))
  } else {
    console.log('❌ Redirect failed - Status:', response.status)
  }
  
  // Check if analytics were recorded
  const clickCount = await prisma.clickEvent.count({
    where: {
      link: {
        slug: 'test-link'
      }
    }
  })
  console.log('📊 Analytics recorded:', clickCount, 'clicks')
}

async function testAdminAuth() {
  console.log('\n🔐 Testing Admin Authentication...')
  
  // Test login
  const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'admin',
      password: 'changeme123'
    })
  })
  
  const loginData = await loginResponse.json()
  if (loginData.success) {
    console.log('✅ Admin login successful')
    
    // Get session cookie
    const setCookie = loginResponse.headers.get('set-cookie')
    if (setCookie) {
      console.log('🍪 Session cookie set')
    }
  } else {
    console.log('❌ Admin login failed:', loginData.error)
  }
}

async function testLinkManagement() {
  console.log('\n🔗 Testing Link Management API...')
  
  // Create a new link
  const createResponse = await fetch(`${BASE_URL}/api/admin/links`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      slug: 'api-test-link',
      defaultTargetUrl: 'https://api-test.com',
      safeFallbackUrl: 'https://safe.api-test.com',
      countryRules: [
        { countryCode: 'FR', targetUrl: 'https://fr.api-test.com' }
      ],
      blockedCountries: ['CN'],
      vpnFilterCountries: ['GB']
    })
  })
  
  if (createResponse.ok) {
    const link = await createResponse.json()
    console.log('✅ Link created:', link.slug)
    
    // Clean up
    await prisma.link.delete({
      where: { id: link.id }
    })
    console.log('🧹 Test link cleaned up')
  } else {
    console.log('❌ Failed to create link')
  }
}

async function checkSystemHealth() {
  console.log('\n🏥 System Health Check...')
  
  // Check database connection
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log('✅ Database connected')
  } catch {
    console.log('❌ Database connection failed')
  }
  
  // Check link count
  const linkCount = await prisma.link.count()
  console.log(`📊 Total links in database: ${linkCount}`)
  
  // Check user count
  const userCount = await prisma.user.count()
  console.log(`👤 Total admin users: ${userCount}`)
  
  // Check click events
  const eventCount = await prisma.clickEvent.count()
  console.log(`📈 Total click events: ${eventCount}`)
}

async function main() {
  console.log('🚀 Running System Tests...')
  
  await checkSystemHealth()
  await testRedirect()
  await testAdminAuth()
  await testLinkManagement()
  
  console.log('\n✨ All tests completed!')
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })