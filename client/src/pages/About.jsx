import { useEffect, useRef, useState } from 'react'
import aboutBanner from '../assets/images/image6.webp'
import SEO from '../components/SEO'

const About = () => {
  const [isVisible, setIsVisible] = useState({})
  const sectionsRef = useRef([])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible((prev) => ({
              ...prev,
              [entry.target.dataset.index]: true,
            }))
          }
        })
      },
      { threshold: 0.1 }
    )

    sectionsRef.current.forEach((el) => {
      if (el) observer.observe(el)
    })

    return () => {
      sectionsRef.current.forEach((el) => {
        if (el) observer.unobserve(el)
      })
    }
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <SEO 
        title="About Us - cPanelForLess | Your Trusted cPanel License Provider"
        description="Learn about cPanelForLess - your trusted source for cPanel licenses. We provide instant delivery, 24/7 support, and the best deals on Admin and Pro licenses."
        keywords="about cPanelForLess, cPanel license provider, hosting solutions, cPanel company"
      />
      {/* Hero Section */}
      <section 
        className="relative text-white py-12 sm:py-16 md:py-20 overflow-hidden bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${aboutBanner})` }}
      >
        {/* Overlay for better text readability */}
        <div className="absolute inset-0 bg-black bg-opacity-50"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold mb-4 sm:mb-6 px-2">
            About Cpanelforless
          </h1>
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl max-w-3xl mx-auto opacity-90 px-2">
            Your trusted partner in cPanel licensing solutions
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 md:py-16">
        {/* Who We Are Section */}
        <section
          ref={(el) => (sectionsRef.current[0] = el)}
          data-index="0"
          className={`mb-8 sm:mb-12 md:mb-16 transition-all duration-1000 ${
            isVisible[0] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 md:p-8 lg:p-12 hover:shadow-2xl transition-shadow duration-300 border border-gray-100">
            <div className="flex items-center mb-4 sm:mb-6">
              <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-gradient-to-br from-primary to-orange-600 rounded-xl flex items-center justify-center mr-3 sm:mr-4 transform hover:rotate-6 transition-transform duration-300">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-primary">Who We Are</h2>
            </div>
            <p className="text-sm sm:text-base md:text-lg text-gray-700 leading-relaxed">
              License Pal is a trusted provider of cPanel licenses, dedicated to helping businesses 
              and agencies manage their web hosting infrastructure efficiently. We understand the 
              importance of reliable hosting control panels and strive to make cPanel licenses 
              accessible to everyone.
            </p>
          </div>
        </section>

        {/* Our Mission Section */}
        <section
          ref={(el) => (sectionsRef.current[1] = el)}
          data-index="1"
          className={`mb-16 transition-all duration-1000 delay-200 ${
            isVisible[1] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="bg-gradient-to-br from-primary/10 to-orange-100 rounded-2xl shadow-xl p-4 sm:p-6 md:p-8 lg:p-12 hover:shadow-2xl transition-all duration-300 border border-primary/20">
            <div className="flex items-center mb-4 sm:mb-6">
              <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-gradient-to-br from-primary to-orange-600 rounded-xl flex items-center justify-center mr-3 sm:mr-4 transform hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-primary">Our Mission</h2>
            </div>
            <p className="text-sm sm:text-base md:text-lg text-gray-700 leading-relaxed">
              Our mission is to simplify the process of acquiring and managing cPanel licenses. 
              We provide transparent pricing, instant delivery, and exceptional customer support 
              to ensure your hosting operations run smoothly.
            </p>
          </div>
        </section>

        {/* What We Offer Section */}
        <section
          ref={(el) => (sectionsRef.current[2] = el)}
          data-index="2"
          className={`mb-8 sm:mb-12 md:mb-16 transition-all duration-1000 delay-300 ${
            isVisible[2] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 md:p-8 lg:p-12 hover:shadow-2xl transition-shadow duration-300 border border-gray-100">
            <div className="flex items-center mb-6 sm:mb-8">
              <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-gradient-to-br from-primary to-orange-600 rounded-xl flex items-center justify-center mr-3 sm:mr-4 transform hover:-rotate-6 transition-transform duration-300">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-primary">What We Offer</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { 
                  title: 'cPanel Admin Cloud', 
                  desc: 'Perfect for small to mid-level agencies (up to 5 accounts)', 
                  icon: (
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  )
                },
                { 
                  title: 'cPanel Pro Cloud', 
                  desc: 'Ideal for growing businesses (up to 30 accounts)', 
                  icon: (
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  )
                },
                { 
                  title: 'Secure Payments', 
                  desc: 'Payment processing through Stripe', 
                  icon: (
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  )
                },
                { 
                  title: 'Instant Delivery', 
                  desc: 'License key delivery via email', 
                  icon: (
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M5.346 19.5v-7.115h-2v-1h5v1h-2V19.5zm0-10.885V4.5h1v4.116zm4.154 0v-1h2V4.5h1v3.116h2v1zm2 10.885v-8.115h1V19.5zm6.154 0v-3.116h-2v-1h5v1h-2V19.5zm0-6.884V4.5h1v8.116z" />
                    </svg>
                  )
                },
                { 
                  title: '24/7 Support', 
                  desc: 'Round-the-clock customer support', 
                  icon: (
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12.003 21q-1.866 0-3.51-.708q-1.643-.709-2.859-1.924t-1.925-2.856T3 12.003t.709-3.51Q4.417 6.85 5.63 5.634t2.857-1.925T11.997 3t3.51.709q1.643.708 2.859 1.922t1.925 2.857t.709 3.509t-.708 3.51t-1.924 2.859t-2.856 1.925t-3.509.709M9.1 19.45l1.739-3.942q-.823-.286-1.42-.888q-.598-.6-.888-1.42l-4.02 1.65q.595 1.6 1.795 2.8t2.794 1.8m-.57-8.65q.253-.82.861-1.395Q10 8.829 10.8 8.53L9.15 4.51q-1.62.62-2.82 1.82T4.513 9.15zm3.466 3.892q1.12 0 1.908-.784q.788-.783.788-1.903t-.784-1.909q-.783-.788-1.903-.788t-1.909.784t-.788 1.904t.784 1.908t1.903.788M14.9 19.45q1.575-.6 2.763-1.787T19.45 14.9l-3.942-1.739q-.26.8-.862 1.4t-1.396.908zm.57-8.7l3.98-1.65q-.6-1.575-1.787-2.762T14.9 4.55l-1.65 3.992q.756.317 1.333.878t.886 1.33" />
                    </svg>
                  )
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="group bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200 hover:border-primary hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
                >
                  <div className="flex items-start">
                    <div className="text-primary mr-4 transform group-hover:scale-125 transition-transform duration-300 flex-shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2 text-gray-800 group-hover:text-primary transition-colors">{item.title}</h3>
                      <p className="text-gray-600 text-sm">{item.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose Us Section */}
        <section
          ref={(el) => (sectionsRef.current[3] = el)}
          data-index="3"
          className={`mb-16 transition-all duration-1000 delay-400 ${
            isVisible[3] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">Why Choose Us</h2>
            <p className="text-gray-600 text-lg">Experience the difference with our premium service</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                title: 'Reliable Service',
                desc: 'We partner directly with cPanel to ensure you get authentic, valid licenses.',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                ),
                gradient: 'from-green-500 to-emerald-600',
              },
              {
                title: 'Fast Delivery',
                desc: 'Receive your license key immediately after payment confirmation.',
                icon: (
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M5.346 19.5v-7.115h-2v-1h5v1h-2V19.5zm0-10.885V4.5h1v4.116zm4.154 0v-1h2V4.5h1v3.116h2v1zm2 10.885v-8.115h1V19.5zm6.154 0v-3.116h-2v-1h5v1h-2V19.5zm0-6.884V4.5h1v8.116z" />
                  </svg>
                ),
                gradient: 'from-blue-500 to-cyan-600',
              },
              {
                title: 'Competitive Pricing',
                desc: 'We offer the best prices in the market with no hidden fees.',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                gradient: 'from-purple-500 to-pink-600',
              },
              {
                title: 'Expert Support',
                desc: 'Our team is always ready to help with any questions or issues.',
                icon: (
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.003 21q-1.866 0-3.51-.708q-1.643-.709-2.859-1.924t-1.925-2.856T3 12.003t.709-3.51Q4.417 6.85 5.63 5.634t2.857-1.925T11.997 3t3.51.709q1.643.708 2.859 1.922t1.925 2.857t.709 3.509t-.708 3.51t-1.924 2.859t-2.856 1.925t-3.509.709M9.1 19.45l1.739-3.942q-.823-.286-1.42-.888q-.598-.6-.888-1.42l-4.02 1.65q.595 1.6 1.795 2.8t2.794 1.8m-.57-8.65q.253-.82.861-1.395Q10 8.829 10.8 8.53L9.15 4.51q-1.62.62-2.82 1.82T4.513 9.15zm3.466 3.892q1.12 0 1.908-.784q.788-.783.788-1.903t-.784-1.909q-.783-.788-1.903-.788t-1.909.784t-.788 1.904t.784 1.908t1.903.788M14.9 19.45q1.575-.6 2.763-1.787T19.45 14.9l-3.942-1.739q-.26.8-.862 1.4t-1.396.908zm.57-8.7l3.98-1.65q-.6-1.575-1.787-2.762T14.9 4.55l-1.65 3.992q.756.317 1.333.878t.886 1.33" />
                  </svg>
                ),
                gradient: 'from-orange-500 to-red-600',
              },
            ].map((item, index) => (
              <div
                key={index}
                className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 border border-gray-100 overflow-hidden"
              >
                <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${item.gradient} opacity-10 rounded-full blur-2xl transform group-hover:scale-150 transition-transform duration-500`}></div>
                <div className={`relative w-16 h-16 bg-gradient-to-br ${item.gradient} rounded-xl flex items-center justify-center mb-6 text-white transform group-hover:rotate-6 group-hover:scale-110 transition-all duration-300`}>
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold mb-3 text-gray-800 group-hover:text-primary transition-colors">{item.title}</h3>
                <p className="text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

export default About

