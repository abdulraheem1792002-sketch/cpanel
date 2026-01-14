import { useParams, Link, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { blogPosts } from './Blog'

const BlogPost = () => {
  const { slug } = useParams()
  const post = blogPosts.find(p => p.slug === slug)

  useEffect(() => {
    if (post) {
      // Update document title for SEO
      document.title = `${post.title} | Cpanelforless Blog`
      
      // Update meta description
      const metaDescription = document.querySelector('meta[name="description"]')
      if (metaDescription) {
        metaDescription.setAttribute('content', post.excerpt)
      } else {
        const meta = document.createElement('meta')
        meta.name = 'description'
        meta.content = post.excerpt
        document.getElementsByTagName('head')[0].appendChild(meta)
      }

      // Add canonical URL
      let canonical = document.querySelector('link[rel="canonical"]')
      if (canonical) {
        canonical.setAttribute('href', `${window.location.origin}/blog/${post.slug}`)
      } else {
        const link = document.createElement('link')
        link.rel = 'canonical'
        link.href = `${window.location.origin}/blog/${post.slug}`
        document.getElementsByTagName('head')[0].appendChild(link)
      }
    }
  }, [post, slug])

  if (!post) {
    return <Navigate to="/blog" replace />
  }

  const categories = [
    { id: 'all', name: 'All Posts' },
    { id: 'guides', name: 'Guides' },
    { id: 'features', name: 'Features' },
    { id: 'business', name: 'Business' },
    { id: 'trends', name: 'Trends' }
  ]

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/blog"
          className="mb-6 text-primary hover:text-orange-600 font-semibold flex items-center gap-2 transition-colors inline-block"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Blog
        </Link>
        
        <article className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          <div className="mb-6">
            <span className="inline-block px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-semibold mb-4">
              {categories.find(cat => cat.id === post.category)?.name}
            </span>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              {post.title}
            </h1>
            <div className="flex items-center gap-4 text-gray-600">
              <span>{post.author}</span>
              <span>•</span>
              <span>{formatDate(post.date)}</span>
              <span>•</span>
              <span>{post.readTime}</span>
            </div>
          </div>
          
          {post.isImage ? (
            <div className="mb-8 rounded-xl overflow-hidden">
              <img 
                src={post.image} 
                alt={post.title}
                className="w-full h-auto object-cover max-h-[40vh]"
              />
            </div>
          ) : (
            <div className="text-6xl mb-8 text-center">{post.image}</div>
          )}
          
          <div className="prose prose-lg max-w-none">
            {post.content.split('\n\n').map((paragraph, index) => {
              // Handle headings
              if (paragraph.startsWith('## ')) {
                return (
                  <h2 key={index} className="text-2xl font-bold text-gray-900 mt-8 mb-4">
                    {paragraph.replace('## ', '')}
                  </h2>
                )
              }
              // Handle code blocks
              if (paragraph.startsWith('```')) {
                const codeContent = paragraph.replace(/```/g, '').trim()
                return (
                  <pre key={index} className="bg-gray-100 p-4 rounded-lg overflow-x-auto mb-6">
                    <code className="text-sm text-gray-800">{codeContent}</code>
                  </pre>
                )
              }
              // Handle regular paragraphs
              return (
                <p key={index} className="text-gray-700 leading-relaxed mb-6 text-lg">
                  {paragraph.split('**').map((part, i) => 
                    i % 2 === 1 ? <strong key={i} className="text-gray-900">{part}</strong> : part
                  )}
                </p>
              )
            })}
          </div>
          
          <div className="mt-12 pt-8 border-t border-gray-200">
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 bg-primary text-white px-8 py-4 rounded-lg font-semibold hover:bg-orange-600 transition-colors"
            >
              Get Your cPanel License
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </article>
      </div>
    </div>
  )
}

export default BlogPost

