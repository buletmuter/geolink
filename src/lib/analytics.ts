import prisma from './prisma'

export type ClickResult = 'redirected' | 'blocked' | 'safe_redirect'
export type IPType = 'residential' | 'mobile' | 'datacenter' | 'unknown'

interface RecordClickParams {
  linkId: string
  countryCode: string | null
  result: ClickResult
  ipType?: IPType
  userAgent?: string
  referrer?: string
}

export async function recordClick(params: RecordClickParams) {
  try {
    const {
      linkId,
      countryCode,
      result,
      ipType = 'unknown',
      userAgent,
      referrer
    } = params
    
    // Simple hash function for user agent
    const userAgentHash = userAgent 
      ? Buffer.from(userAgent).toString('base64').substring(0, 16)
      : null
    
    // Extract referrer domain if provided
    let referrerDomain: string | null = null
    if (referrer) {
      try {
        const url = new URL(referrer)
        referrerDomain = url.hostname
      } catch {}
    }
    
    // Record the click event
    await prisma.clickEvent.create({
      data: {
        linkId,
        countryCode,
        result,
        ipType,
        userAgentHash,
        referrerDomain
      }
    })
    
    // Update daily stats
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const existingStats = await prisma.dailyLinkStats.findUnique({
      where: {
        linkId_date: {
          linkId,
          date: today
        }
      }
    })
    
    if (existingStats) {
      const byCountry = JSON.parse(existingStats.byCountry || '{}')
      if (countryCode) {
        byCountry[countryCode] = (byCountry[countryCode] || 0) + 1
      }
      
      await prisma.dailyLinkStats.update({
        where: { id: existingStats.id },
        data: {
          totalClicks: existingStats.totalClicks + 1,
          byCountry: JSON.stringify(byCountry)
        }
      })
    } else {
      const byCountry = countryCode ? { [countryCode]: 1 } : {}
      
      await prisma.dailyLinkStats.create({
        data: {
          linkId,
          date: today,
          totalClicks: 1,
          byCountry: JSON.stringify(byCountry)
        }
      })
    }
  } catch (error) {
    // Log error but don't fail the redirect
    console.error('Failed to record analytics:', error)
  }
}