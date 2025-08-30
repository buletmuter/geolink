const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function generateTestData() {
  // Find the test link
  const link = await prisma.link.findFirst({
    where: { slug: 'test-link' }
  })
  
  if (!link) {
    console.log('No test link found. Please create a link first.')
    return
  }
  
  console.log('Generating test data for link:', link.slug)
  
  // Countries and their weights for realistic distribution
  const countries = [
    { code: 'US', weight: 30 },
    { code: 'GB', weight: 20 },
    { code: 'DE', weight: 15 },
    { code: 'FR', weight: 10 },
    { code: 'IT', weight: 8 },
    { code: 'ES', weight: 5 },
    { code: 'NL', weight: 4 },
    { code: 'CA', weight: 3 },
    { code: 'AU', weight: 3 },
    { code: 'JP', weight: 2 }
  ]
  
  const results = ['redirected', 'blocked', 'safe_redirect']
  const ipTypes = ['residential', 'mobile', 'datacenter', 'unknown']
  
  // Generate clicks for the last 7 days
  const now = new Date()
  const clickPromises = []
  
  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    const date = new Date(now)
    date.setDate(date.getDate() - daysAgo)
    date.setHours(0, 0, 0, 0)
    
    // Generate 10-50 clicks per day
    const clicksPerDay = Math.floor(Math.random() * 40) + 10
    
    for (let i = 0; i < clicksPerDay; i++) {
      // Select country based on weights
      const randomNum = Math.random() * 100
      let accumWeight = 0
      let selectedCountry = 'US'
      
      for (const country of countries) {
        accumWeight += country.weight
        if (randomNum <= accumWeight) {
          selectedCountry = country.code
          break
        }
      }
      
      // Determine result based on country
      let result = 'redirected'
      if (selectedCountry === 'NL') {
        result = 'blocked' // Netherlands is blocked in our test link
      } else if (Math.random() < 0.1) {
        result = 'safe_redirect' // 10% chance of safe redirect
      }
      
      // Random IP type
      const ipType = ipTypes[Math.floor(Math.random() * ipTypes.length)]
      
      // Create click event with random time during the day
      const clickTime = new Date(date)
      clickTime.setHours(Math.floor(Math.random() * 24))
      clickTime.setMinutes(Math.floor(Math.random() * 60))
      
      clickPromises.push(
        prisma.clickEvent.create({
          data: {
            linkId: link.id,
            occurredAt: clickTime,
            countryCode: selectedCountry,
            result,
            ipType,
            userAgentHash: Math.random().toString(36).substring(2, 18),
            referrerDomain: Math.random() > 0.5 ? 'google.com' : 'facebook.com'
          }
        })
      )
    }
  }
  
  // Execute all click creations
  await Promise.all(clickPromises)
  
  // Update daily stats
  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    const date = new Date(now)
    date.setDate(date.getDate() - daysAgo)
    date.setHours(0, 0, 0, 0)
    
    const endDate = new Date(date)
    endDate.setDate(endDate.getDate() + 1)
    
    // Count clicks for this day
    const clicks = await prisma.clickEvent.findMany({
      where: {
        linkId: link.id,
        occurredAt: {
          gte: date,
          lt: endDate
        }
      }
    })
    
    // Calculate country distribution
    const byCountry = {}
    clicks.forEach(click => {
      if (click.countryCode) {
        byCountry[click.countryCode] = (byCountry[click.countryCode] || 0) + 1
      }
    })
    
    // Update or create daily stats
    await prisma.dailyLinkStats.upsert({
      where: {
        linkId_date: {
          linkId: link.id,
          date
        }
      },
      update: {
        totalClicks: clicks.length,
        byCountry: JSON.stringify(byCountry)
      },
      create: {
        linkId: link.id,
        date,
        totalClicks: clicks.length,
        byCountry: JSON.stringify(byCountry)
      }
    })
  }
  
  // Get summary
  const totalClicks = await prisma.clickEvent.count({
    where: { linkId: link.id }
  })
  
  const countryDistribution = await prisma.clickEvent.groupBy({
    by: ['countryCode'],
    where: { linkId: link.id },
    _count: true
  })
  
  console.log(`\n✅ Test data generated successfully!`)
  console.log(`📊 Total clicks: ${totalClicks}`)
  console.log(`🌍 Countries:`)
  countryDistribution
    .sort((a, b) => b._count - a._count)
    .forEach(c => {
      console.log(`   ${c.countryCode}: ${c._count} clicks`)
    })
}

generateTestData()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })