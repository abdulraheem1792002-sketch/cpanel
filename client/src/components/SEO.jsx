import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SEO = ({ 
  title, 
  description, 
  keywords, 
  image, 
  type = 'website',
  structuredData 
}) => {
  const location = useLocation()
  const siteUrl = 'https://www.cpanelforless.com'
  const currentUrl = `${siteUrl}${location.pathname}`
  const defaultImage = `${siteUrl}/cpanellogo.png`
  const ogImage = image || defaultImage

  useEffect(() => {
    // Update document title
    document.title = title || 'cPanelForLess - cPanel License Sales'

    // Update or create meta description
    let metaDescription = document.querySelector('meta[name="description"]')
    if (metaDescription) {
      metaDescription.setAttribute('content', description || 'Your trusted source for cPanel licenses. Get the best deals on Admin and Pro licenses with instant delivery and 24/7 support.')
    } else {
      metaDescription = document.createElement('meta')
      metaDescription.name = 'description'
      metaDescription.content = description || 'Your trusted source for cPanel licenses. Get the best deals on Admin and Pro licenses with instant delivery and 24/7 support.'
      document.getElementsByTagName('head')[0].appendChild(metaDescription)
    }

    // Update or create meta keywords
    if (keywords) {
      let metaKeywords = document.querySelector('meta[name="keywords"]')
      if (metaKeywords) {
        metaKeywords.setAttribute('content', keywords)
      } else {
        metaKeywords = document.createElement('meta')
        metaKeywords.name = 'keywords'
        metaKeywords.content = keywords
        document.getElementsByTagName('head')[0].appendChild(metaKeywords)
      }
    }

    // Open Graph tags
    const updateOrCreateMeta = (property, content) => {
      let meta = document.querySelector(`meta[property="${property}"]`)
      if (meta) {
        meta.setAttribute('content', content)
      } else {
        meta = document.createElement('meta')
        meta.setAttribute('property', property)
        meta.setAttribute('content', content)
        document.getElementsByTagName('head')[0].appendChild(meta)
      }
    }

    // Twitter Card tags
    const updateOrCreateMetaName = (name, content) => {
      let meta = document.querySelector(`meta[name="${name}"]`)
      if (meta) {
        meta.setAttribute('content', content)
      } else {
        meta = document.createElement('meta')
        meta.setAttribute('name', name)
        meta.setAttribute('content', content)
        document.getElementsByTagName('head')[0].appendChild(meta)
      }
    }

    // Open Graph
    updateOrCreateMeta('og:title', title || 'cPanelForLess - cPanel License Sales')
    updateOrCreateMeta('og:description', description || 'Your trusted source for cPanel licenses. Get the best deals on Admin and Pro licenses with instant delivery and 24/7 support.')
    updateOrCreateMeta('og:image', ogImage)
    updateOrCreateMeta('og:url', currentUrl)
    updateOrCreateMeta('og:type', type)
    updateOrCreateMeta('og:site_name', 'cPanelForLess')

    // Twitter Card
    updateOrCreateMetaName('twitter:card', 'summary_large_image')
    updateOrCreateMetaName('twitter:title', title || 'cPanelForLess - cPanel License Sales')
    updateOrCreateMetaName('twitter:description', description || 'Your trusted source for cPanel licenses. Get the best deals on Admin and Pro licenses with instant delivery and 24/7 support.')
    updateOrCreateMetaName('twitter:image', ogImage)

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) {
      canonical.setAttribute('href', currentUrl)
    } else {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      canonical.href = currentUrl
      document.getElementsByTagName('head')[0].appendChild(canonical)
    }

    // Structured Data (JSON-LD)
    if (structuredData) {
      let existingScript = document.querySelector('script[type="application/ld+json"]')
      if (existingScript) {
        existingScript.textContent = JSON.stringify(structuredData)
      } else {
        const script = document.createElement('script')
        script.type = 'application/ld+json'
        script.textContent = JSON.stringify(structuredData)
        document.getElementsByTagName('head')[0].appendChild(script)
      }
    }
  }, [title, description, keywords, ogImage, currentUrl, type, structuredData])

  return null
}

export default SEO


