// Market price service with multiple data sources
export const fetchMarketPrices = async (crop, location) => {
  const sources = [
    () => fetchGovernmentPrices(crop, location),
    () => fetchPlatformPrices(crop, location),
    () => fetchAPIData(crop, location)
  ]

  for (const source of sources) {
    try {
      const data = await source()
      if (data) return data
    } catch (error) {
      console.log('Price source failed, trying next...')
    }
  }

  return getMockPriceData(crop, location)
}

// Government APMC data (simulated)
const fetchGovernmentPrices = async (crop, location) => {
  // In real implementation, integrate with:
  // - APMC (Agricultural Produce Market Committee) APIs
  // - eNAM (National Agriculture Market) portal
  // - State agriculture department APIs
  
  const govPrices = {
    tomato: { min: 35, max: 55, modal: 45, trend: 'up' },
    onion: { min: 28, max: 45, modal: 35, trend: 'down' },
    potato: { min: 18, max: 32, modal: 25, trend: 'stable' },
    rice: { min: 22, max: 30, modal: 26, trend: 'up' },
    wheat: { min: 20, max: 28, modal: 24, trend: 'stable' }
  }

  const priceData = govPrices[crop.toLowerCase()]
  if (!priceData) return null

  return {
    source: 'Government APMC',
    crop,
    location,
    prices: {
      current: priceData.modal + Math.floor(Math.random() * 6) - 3,
      min: priceData.min,
      max: priceData.max,
      modal: priceData.modal
    },
    trend: priceData.trend,
    timestamp: new Date().toISOString(),
    reliability: 95
  }
}

// Platform-based prices from actual listings
const fetchPlatformPrices = async (crop, location) => {
  try {
    const { supabase } = await import('../lib/supabase')
    
    const { data: products } = await supabase
      .from('products')
      .select(`
        price,
        quantity,
        created_at,
        profiles (location)
      `)
      .ilike('crop_name', `%${crop}%`)
      .gt('quantity', 0)
      .order('created_at', { ascending: false })
      .limit(50)

    if (!products || products.length === 0) return null

    // Filter by location if specified
    const locationFiltered = location ? 
      products.filter(p => p.profiles?.location?.toLowerCase().includes(location.toLowerCase())) :
      products

    const relevantProducts = locationFiltered.length > 0 ? locationFiltered : products

    const prices = relevantProducts.map(p => p.price)
    const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length
    const minPrice = Math.min(...prices)
    const maxPrice = Math.max(...prices)

    // Calculate trend based on recent vs older prices
    const recentPrices = prices.slice(0, Math.floor(prices.length / 2))
    const olderPrices = prices.slice(Math.floor(prices.length / 2))
    const recentAvg = recentPrices.reduce((sum, p) => sum + p, 0) / recentPrices.length
    const olderAvg = olderPrices.reduce((sum, p) => sum + p, 0) / olderPrices.length
    
    let trend = 'stable'
    if (recentAvg > olderAvg * 1.05) trend = 'up'
    else if (recentAvg < olderAvg * 0.95) trend = 'down'

    return {
      source: 'Platform Data',
      crop,
      location,
      prices: {
        current: Math.round(avgPrice),
        min: Math.round(minPrice),
        max: Math.round(maxPrice),
        modal: Math.round(avgPrice)
      },
      trend,
      timestamp: new Date().toISOString(),
      reliability: 85,
      sampleSize: relevantProducts.length
    }
  } catch (error) {
    return null
  }
}

// External API data (AgriMarket, etc.)
const fetchAPIData = async (crop, location) => {
  // Placeholder for external agriculture APIs
  // Could integrate with:
  // - AgriMarket APIs
  // - Commodity trading platforms
  // - International price indices
  
  return null
}

// Fallback mock data
const getMockPriceData = (crop, location) => {
  const basePrices = {
    tomato: 45,
    onion: 35,
    potato: 25,
    rice: 26,
    wheat: 24,
    cabbage: 20,
    carrot: 35,
    cucumber: 25,
    okra: 30,
    spinach: 15
  }

  const basePrice = basePrices[crop.toLowerCase()] || 30
  const variation = Math.floor(Math.random() * 10) - 5 // ±5 variation

  return {
    source: 'Estimated',
    crop,
    location,
    prices: {
      current: basePrice + variation,
      min: Math.round(basePrice * 0.8),
      max: Math.round(basePrice * 1.3),
      modal: basePrice
    },
    trend: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)],
    timestamp: new Date().toISOString(),
    reliability: 60
  }
}

// Search crops with price data
export const searchCropsWithPrices = async (searchTerm) => {
  try {
    const { supabase } = await import('../lib/supabase')
    
    const { data: products } = await supabase
      .from('products')
      .select('crop_name, price, quantity, created_at')
      .ilike('crop_name', `%${searchTerm}%`)
      .gt('quantity', 0)
      .order('created_at', { ascending: false })

    if (!products || products.length === 0) {
      // Return common crops if no results
      return getCommonCrops().filter(crop => 
        crop.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Group by crop name and calculate averages
    const cropGroups = products.reduce((acc, product) => {
      const cropName = product.crop_name
      if (!acc[cropName]) {
        acc[cropName] = []
      }
      acc[cropName].push(product)
      return acc
    }, {})

    return Object.keys(cropGroups).map(cropName => {
      const cropProducts = cropGroups[cropName]
      const avgPrice = cropProducts.reduce((sum, p) => sum + p.price, 0) / cropProducts.length
      const totalQuantity = cropProducts.reduce((sum, p) => sum + p.quantity, 0)

      return {
        name: cropName,
        price: Math.round(avgPrice),
        quantity: totalQuantity,
        listings: cropProducts.length,
        lastUpdated: cropProducts[0].created_at
      }
    })
  } catch (error) {
    return getCommonCrops().filter(crop => 
      crop.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }
}

const getCommonCrops = () => [
  { name: 'Tomato', price: 45, quantity: 1000, listings: 15 },
  { name: 'Onion', price: 35, quantity: 800, listings: 12 },
  { name: 'Potato', price: 25, quantity: 1200, listings: 18 },
  { name: 'Rice', price: 26, quantity: 2000, listings: 25 },
  { name: 'Wheat', price: 24, quantity: 1500, listings: 20 },
  { name: 'Cabbage', price: 20, quantity: 600, listings: 8 },
  { name: 'Carrot', price: 35, quantity: 400, listings: 10 },
  { name: 'Cucumber', price: 25, quantity: 300, listings: 7 }
]

// Real-time price updates
export const subscribeToRealTimePrices = (callback) => {
  const { supabase } = require('../lib/supabase')
  
  return supabase
    .channel('price-updates')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'products'
    }, callback)
    .subscribe()
}