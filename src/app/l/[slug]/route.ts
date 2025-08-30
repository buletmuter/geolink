import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getCountryFromRequest } from '@/lib/geo-ip'
import { checkIPReputation } from '@/lib/ip-reputation'
import { recordClick } from '@/lib/analytics'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface CountryRule {
  countryCode: string
  targetUrl: string
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const startTime = Date.now()
  const { slug } = await params
  
  try {
    // 1. Resolve link by slug
    const link = await prisma.link.findUnique({
      where: { slug }
    })
    
    if (!link) {
      return new NextResponse('Not Found', { status: 404 })
    }
    
    // 2. Determine country
    const country = await getCountryFromRequest()
    const userAgent = request.headers.get('user-agent') || undefined
    const referrer = request.headers.get('referer') || undefined
    
    // Parse JSON fields
    const countryRules: CountryRule[] = JSON.parse(link.countryRules || '[]')
    const blockedCountries: string[] = JSON.parse(link.blockedCountries || '[]')
    const vpnFilterCountries: string[] = JSON.parse(link.vpnFilterCountries || '[]')
    
    // 3. Check if country is blocked
    if (country && blockedCountries.includes(country)) {
      // Record analytics
      await recordClick({
        linkId: link.id,
        countryCode: country,
        result: 'blocked',
        userAgent,
        referrer
      })
      
      // Redirect to safe fallback or return 403
      if (link.safeFallbackUrl) {
        return NextResponse.redirect(link.safeFallbackUrl, { status: 302 })
      }
      return new NextResponse('Forbidden', { status: 403 })
    }
    
    // 4. Check VPN/Proxy filtering for this country
    let ipType: 'residential' | 'mobile' | 'datacenter' | 'unknown' = 'unknown'
    if (country && vpnFilterCountries.includes(country)) {
      const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
                      request.headers.get('x-real-ip') ||
                      request.headers.get('cf-connecting-ip')
      
      if (clientIP) {
        const reputation = await checkIPReputation(clientIP)
        if (reputation) {
          if (reputation.isVPN || reputation.isProxy || reputation.isDatacenter) {
            ipType = 'datacenter'
            
            // Record analytics
            await recordClick({
              linkId: link.id,
              countryCode: country,
              result: 'safe_redirect',
              ipType,
              userAgent,
              referrer
            })
            
            // Redirect to safe fallback
            if (link.safeFallbackUrl) {
              return NextResponse.redirect(link.safeFallbackUrl, { status: 302 })
            }
            return new NextResponse('Forbidden', { status: 403 })
          } else if (reputation.isMobile) {
            ipType = 'mobile'
          } else if (reputation.isResidential) {
            ipType = 'residential'
          }
        }
      }
    }
    
    // 5. Determine target URL based on country rules
    let targetUrl = link.defaultTargetUrl
    
    if (country) {
      const countryRule = countryRules.find(rule => rule.countryCode === country)
      if (countryRule) {
        targetUrl = countryRule.targetUrl
      }
    }
    
    // 6. Record analytics
    await recordClick({
      linkId: link.id,
      countryCode: country,
      result: 'redirected',
      ipType,
      userAgent,
      referrer
    })
    
    // 7. Ensure we're under 50ms (excluding external API calls)
    const elapsed = Date.now() - startTime
    if (elapsed > 50) {
      console.warn(`Redirect took ${elapsed}ms for slug: ${slug}`)
    }
    
    // 8. Issue redirect
    return NextResponse.redirect(targetUrl, { status: 302 })
    
  } catch (error) {
    console.error('Error in redirect handler:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}