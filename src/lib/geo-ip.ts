import { headers } from 'next/headers'

export async function getCountryFromRequest(): Promise<string | null> {
  const headersList = await headers()
  
  // Try Vercel header first
  const vercelCountry = headersList.get('x-vercel-ip-country')
  if (vercelCountry) return vercelCountry
  
  // Try Cloudflare header
  const cfCountry = headersList.get('cf-ipcountry')
  if (cfCountry) return cfCountry
  
  // Try generic geo headers
  const geoCountry = headersList.get('x-geo-country')
  if (geoCountry) return geoCountry
  
  // Fallback: could implement IP-based lookup here
  // For now, return null to indicate unknown
  return null
}

export function getClientIP(): string | null {
  const headersList = headers()
  
  // Try various headers in order of preference
  const forwardedFor = headersList.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }
  
  const realIP = headersList.get('x-real-ip')
  if (realIP) return realIP
  
  const cfConnectingIP = headersList.get('cf-connecting-ip')
  if (cfConnectingIP) return cfConnectingIP
  
  return null
}