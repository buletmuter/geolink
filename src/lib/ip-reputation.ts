const cache = new Map<string, { data: any; expires: number }>()

export interface IPReputationResult {
  isVPN: boolean
  isProxy: boolean
  isDatacenter: boolean
  isResidential: boolean
  isMobile: boolean
}

export async function checkIPReputation(ip: string): Promise<IPReputationResult | null> {
  // Check cache first
  const cached = cache.get(ip)
  if (cached && cached.expires > Date.now()) {
    return cached.data
  }
  
  const apiKey = process.env.IPQUALITYSCORE_API_KEY
  if (!apiKey) {
    // No API key configured, return null
    return null
  }
  
  try {
    // IPQualityScore API with strict timeout
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 200) // 200ms timeout
    
    const response = await fetch(
      `https://ipqualityscore.com/api/json/ip/${apiKey}/${ip}`,
      { signal: controller.signal }
    )
    
    clearTimeout(timeout)
    
    if (!response.ok) {
      return null
    }
    
    const data = await response.json()
    
    const result: IPReputationResult = {
      isVPN: data.vpn || false,
      isProxy: data.proxy || false,
      isDatacenter: data.hosting || false,
      isResidential: !data.vpn && !data.proxy && !data.hosting && !data.mobile,
      isMobile: data.mobile || false
    }
    
    // Cache for 5 minutes
    cache.set(ip, {
      data: result,
      expires: Date.now() + 5 * 60 * 1000
    })
    
    return result
  } catch (error) {
    // Timeout or error - fail open
    console.error('IP reputation check failed:', error)
    return null
  }
}

// Clean up old cache entries periodically
setInterval(() => {
  const now = Date.now()
  for (const [key, value] of cache.entries()) {
    if (value.expires < now) {
      cache.delete(key)
    }
  }
}, 60 * 1000) // Every minute