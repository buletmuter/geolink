const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function seedDemoData() {
  console.log('🌱 Seeding demo data...\n')
  
  // Clear existing data
  console.log('🧹 Clearing existing data...')
  await prisma.clickEvent.deleteMany()
  await prisma.dailyLinkStats.deleteMany()
  await prisma.link.deleteMany()
  await prisma.user.deleteMany()
  
  // Create admin user
  console.log('👤 Creating admin user...')
  const bcrypt = require('bcryptjs')
  const hashedPassword = await bcrypt.hash('changeme123', 10)
  await prisma.user.create({
    data: {
      username: 'admin',
      passwordHash: hashedPassword
    }
  })
  
  // Create demo links
  console.log('🔗 Creating demo links...')
  
  const links = await Promise.all([
    prisma.link.create({
      data: {
        slug: 'black-friday-2024',
        defaultTargetUrl: 'https://shop.example.com/black-friday',
        safeFallbackUrl: 'https://example.com',
        countryRules: JSON.stringify([
          { countryCode: 'US', targetUrl: 'https://us.shop.example.com/black-friday' },
          { countryCode: 'GB', targetUrl: 'https://uk.shop.example.com/black-friday' },
          { countryCode: 'DE', targetUrl: 'https://de.shop.example.com/black-friday' }
        ]),
        blockedCountries: JSON.stringify(['CN', 'RU']),
        vpnFilterCountries: JSON.stringify(['US', 'GB'])
      }
    }),
    prisma.link.create({
      data: {
        slug: 'summer-sale',
        defaultTargetUrl: 'https://store.example.com/summer',
        safeFallbackUrl: 'https://example.com/offers',
        countryRules: JSON.stringify([
          { countryCode: 'FR', targetUrl: 'https://fr.store.example.com/ete' },
          { countryCode: 'ES', targetUrl: 'https://es.store.example.com/verano' },
          { countryCode: 'IT', targetUrl: 'https://it.store.example.com/estate' }
        ]),
        blockedCountries: JSON.stringify(['KP', 'IR']),
        vpnFilterCountries: JSON.stringify(['FR', 'DE', 'IT'])
      }
    }),
    prisma.link.create({
      data: {
        slug: 'product-launch',
        defaultTargetUrl: 'https://product.example.com/new',
        safeFallbackUrl: 'https://example.com/coming-soon',
        countryRules: JSON.stringify([
          { countryCode: 'JP', targetUrl: 'https://jp.product.example.com/new' },
          { countryCode: 'KR', targetUrl: 'https://kr.product.example.com/new' },
          { countryCode: 'AU', targetUrl: 'https://au.product.example.com/new' }
        ]),
        blockedCountries: JSON.stringify([]),
        vpnFilterCountries: JSON.stringify(['JP', 'KR', 'AU', 'US'])
      }
    }),
    prisma.link.create({
      data: {
        slug: 'exclusive-offer',
        defaultTargetUrl: 'https://vip.example.com/offer',
        safeFallbackUrl: 'https://example.com/signup',
        countryRules: JSON.stringify([
          { countryCode: 'CA', targetUrl: 'https://ca.vip.example.com/offer' },
          { countryCode: 'MX', targetUrl: 'https://mx.vip.example.com/oferta' }
        ]),
        blockedCountries: JSON.stringify(['IN', 'PK', 'BD']),
        vpnFilterCountries: JSON.stringify(['CA', 'US', 'MX'])
      }
    })
  ])
  
  console.log(`✅ Created ${links.length} demo links\n`)
  
  // Generate realistic click data
  console.log('📊 Generating click data...')
  
  // Country distribution (more realistic)
  const countryDistribution = [
    { code: 'US', weight: 35, name: 'United States' },
    { code: 'GB', weight: 15, name: 'United Kingdom' },
    { code: 'DE', weight: 12, name: 'Germany' },
    { code: 'FR', weight: 8, name: 'France' },
    { code: 'CA', weight: 6, name: 'Canada' },
    { code: 'AU', weight: 5, name: 'Australia' },
    { code: 'IT', weight: 4, name: 'Italy' },
    { code: 'ES', weight: 4, name: 'Spain' },
    { code: 'NL', weight: 3, name: 'Netherlands' },
    { code: 'JP', weight: 2, name: 'Japan' },
    { code: 'BR', weight: 2, name: 'Brazil' },
    { code: 'IN', weight: 1, name: 'India' },
    { code: 'KR', weight: 1, name: 'South Korea' },
    { code: 'MX', weight: 1, name: 'Mexico' },
    { code: 'CN', weight: 0.5, name: 'China' },
    { code: 'RU', weight: 0.5, name: 'Russia' }
  ]
  
  const ipTypes = [
    { type: 'residential', weight: 60 },
    { type: 'mobile', weight: 25 },
    { type: 'datacenter', weight: 10 },
    { type: 'unknown', weight: 5 }
  ]
  
  const referrers = [
    'google.com', 'facebook.com', 'twitter.com', 'instagram.com', 
    'youtube.com', 'reddit.com', 'linkedin.com', 'pinterest.com',
    'tiktok.com', null
  ]
  
  // Generate clicks for each link
  for (const link of links) {
    const linkData = {
      slug: link.slug,
      blockedCountries: JSON.parse(link.blockedCountries),
      vpnFilterCountries: JSON.parse(link.vpnFilterCountries),
      totalClicks: 0,
      countryCounts: {}
    }
    
    // Generate clicks for the last 30 days
    const now = new Date()
    const dailyStats = {}
    
    for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
      const date = new Date(now)
      date.setDate(date.getDate() - daysAgo)
      date.setHours(0, 0, 0, 0)
      
      // Variable traffic pattern (weekends have less traffic)
      const dayOfWeek = date.getDay()
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
      const baseClicks = isWeekend ? 20 : 50
      
      // Add some randomness and trends
      const trendMultiplier = 1 + (29 - daysAgo) * 0.02 // Growing trend
      const randomVariation = 0.5 + Math.random() // 50% to 150% variation
      const clicksToday = Math.floor(baseClicks * trendMultiplier * randomVariation)
      
      const dateKey = date.toISOString().split('T')[0]
      dailyStats[dateKey] = { total: 0, byCountry: {} }
      
      for (let click = 0; click < clicksToday; click++) {
        // Select country based on weights
        const countryRand = Math.random() * 100
        let accumWeight = 0
        let selectedCountry = null
        
        for (const country of countryDistribution) {
          accumWeight += country.weight
          if (countryRand <= accumWeight) {
            selectedCountry = country.code
            break
          }
        }
        
        // Select IP type based on weights
        const ipRand = Math.random() * 100
        let ipAccum = 0
        let selectedIpType = 'unknown'
        
        for (const ipType of ipTypes) {
          ipAccum += ipType.weight
          if (ipRand <= ipAccum) {
            selectedIpType = ipType.type
            break
          }
        }
        
        // Determine result based on country and link rules
        let result = 'redirected'
        
        if (linkData.blockedCountries.includes(selectedCountry)) {
          result = 'blocked'
        } else if (linkData.vpnFilterCountries.includes(selectedCountry) && 
                   selectedIpType === 'datacenter' && 
                   Math.random() < 0.7) {
          result = 'safe_redirect'
        }
        
        // Random time during the day (with realistic distribution)
        const hour = Math.floor(Math.random() * 24)
        const minute = Math.floor(Math.random() * 60)
        const clickTime = new Date(date)
        clickTime.setHours(hour, minute)
        
        // Create click event
        await prisma.clickEvent.create({
          data: {
            linkId: link.id,
            occurredAt: clickTime,
            countryCode: selectedCountry,
            result,
            ipType: selectedIpType,
            userAgentHash: Math.random().toString(36).substring(2, 18),
            referrerDomain: referrers[Math.floor(Math.random() * referrers.length)]
          }
        })
        
        // Update stats
        linkData.totalClicks++
        dailyStats[dateKey].total++
        if (selectedCountry) {
          dailyStats[dateKey].byCountry[selectedCountry] = 
            (dailyStats[dateKey].byCountry[selectedCountry] || 0) + 1
          linkData.countryCounts[selectedCountry] = 
            (linkData.countryCounts[selectedCountry] || 0) + 1
        }
      }
    }
    
    // Create daily stats records
    for (const [dateStr, stats] of Object.entries(dailyStats)) {
      if (stats.total > 0) {
        await prisma.dailyLinkStats.create({
          data: {
            linkId: link.id,
            date: new Date(dateStr),
            totalClicks: stats.total,
            byCountry: JSON.stringify(stats.byCountry)
          }
        })
      }
    }
    
    console.log(`  📈 ${link.slug}: ${linkData.totalClicks} clicks`)
    
    // Show top countries
    const topCountries = Object.entries(linkData.countryCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([code, count]) => `${code}:${count}`)
      .join(', ')
    console.log(`     Top countries: ${topCountries}`)
  }
  
  // Summary
  const totalLinks = await prisma.link.count()
  const totalClicks = await prisma.clickEvent.count()
  const totalStats = await prisma.dailyLinkStats.count()
  
  console.log('\n✨ Demo data seeding complete!')
  console.log(`📊 Summary:`)
  console.log(`   - Links: ${totalLinks}`)
  console.log(`   - Click Events: ${totalClicks}`)
  console.log(`   - Daily Stats: ${totalStats}`)
  console.log('\n🔐 Login credentials:')
  console.log('   Username: admin')
  console.log('   Password: changeme123')
}

seedDemoData()
  .catch(error => {
    console.error('❌ Error seeding data:', error)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })