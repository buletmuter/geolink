import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    await requireAuth()
    
    const links = await prisma.link.findMany({
      orderBy: { createdAt: 'desc' }
    })
    
    return NextResponse.json(links)
  } catch (error) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth()
    
    const data = await request.json()
    
    const link = await prisma.link.create({
      data: {
        slug: data.slug,
        defaultTargetUrl: data.defaultTargetUrl,
        safeFallbackUrl: data.safeFallbackUrl || null,
        countryRules: JSON.stringify(data.countryRules || []),
        blockedCountries: JSON.stringify(data.blockedCountries || []),
        vpnFilterCountries: JSON.stringify(data.vpnFilterCountries || [])
      }
    })
    
    return NextResponse.json(link)
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to create link' },
      { status: 500 }
    )
  }
}