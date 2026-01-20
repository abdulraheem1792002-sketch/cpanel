import { useState } from 'react'
import { Link } from 'react-router-dom'
import blog1Image from '../assets/images/blog1.webp'
import serverOptimizationImage from '../assets/images/cpanel server optimisation.webp'
import migrationImage from '../assets/images/cpanel migration.webp'
import bannerImage from '../assets/images/banner home.png'

export const blogPosts = [
  {
    id: 9,
    slug: 'seamless-cpanel-migration-step-by-step-guide-2026',
    title: 'Seamless cPanel Migration: Your Step-by-Step Guide for 2026',
    excerpt: 'Learn how to migrate your cPanel server seamlessly with minimal downtime. This comprehensive guide covers planning, WHM Transfer Tool, verification, and troubleshooting for successful migrations.',
    content: `Migrating a website or an entire server can feel like walking a tightrope – one wrong step, and your online presence could take a tumble. But with cPanel's robust migration tools and a clear strategy, the process can be surprisingly smooth.

This guide will walk you through the essential steps for a successful cPanel migration in 2026, ensuring minimal downtime and maximum peace of mind.

## 1. Planning is Paramount: Before You Start

A successful migration begins long before you touch any tools.

**Audit Your Data:** Before moving, identify all accounts, databases, email accounts, and custom configurations. What needs to move? What can be left behind?

**Choose Your Method:**

- **WHM Transfer Tool (Full Server):** Ideal for moving all accounts from one cPanel server to another.

- **cPanel Backup & Restore (Individual Account):** Best for moving a single website or a few specific accounts.

- **Manual Migration:** For highly customized setups or non-cPanel sources, but significantly more complex.

**New Server Setup:** Ensure your destination server is properly configured, has cPanel installed, and meets the necessary resource requirements. Crucially, verify it has enough disk space!

**SSH Access:** Confirm you have root SSH access to both the source and destination servers.

**Backup, Backup, Backup:** Create a full backup of your source server before you start the migration process. This is your safety net.

## 2. Using the WHM Transfer Tool (Recommended for Full Server Migrations)

The WHM Transfer Tool is cPanel's built-in powerhouse for migrating multiple accounts.

**Access the Destination Server's WHM:** Log in to the WebHost Manager (WHM) of your new server as root.

**Navigate to Transfer Tool:** Go to Transfers > Transfer Tool.

**Enter Source Server Details:**

- **Remote Server Address:** Enter the IP address of your old cPanel server.

- **Remote Server SSH Port:** Usually 22.

- **Root Password or SSH Key:** Provide the root password for the old server or configure SSH key-based authentication for a more secure, password-less transfer.

**Select Accounts:** The tool will connect to the old server and list all available cPanel accounts. Select the accounts you wish to transfer. You can also specify bandwidth limits if needed.

**Start Transfer:** Initiate the transfer. The tool will copy all files, databases, email accounts, and cPanel settings for the selected accounts. This can take anywhere from minutes to hours, depending on data size and network speed.

**Monitor Progress:** WHM provides real-time progress updates. Do not close the window until the transfer is complete.

## 3. Post-Migration Verification and DNS Update

The migration isn't complete until everything is live and working.

**Temporary URL Testing:** Before updating DNS, test your migrated sites on the new server using temporary URLs (e.g., http://new-server-ip/~username). This allows you to catch any issues without affecting live traffic.

**Verify All Services:**

- **Websites:** Check all critical pages, forms, and functionalities.

- **Databases:** Confirm all database-driven content is loading correctly.

- **Emails:** Send and receive test emails for migrated accounts.

- **Cron Jobs:** Ensure any scheduled tasks are running as expected.

**Update DNS Records:** Once you are confident everything is working on the new server, update your domain's A records at your domain registrar to point to the new server's IP address.

**TTL (Time To Live):** Reduce your DNS TTL settings to a lower value (e.g., 300 seconds or 5 minutes) before migration to speed up the propagation process.

**Monitor Propagation:** DNS changes can take 24-48 hours to fully propagate worldwide, though often it's much faster.

## 4. Troubleshooting Common Migration Issues

**Permissions Errors:** Often caused by incorrect file ownership or permissions on the new server. Use the following commands:

\`\`\`
chown -R user:user /home/user/public_html
find /home/user/public_html -type d -exec chmod 755 {} +
find /home/user/public_html -type f -exec chmod 644 {} +
\`\`\`

**Database Connection Issues:** Check wp-config.php (for WordPress) or similar configuration files to ensure the database username, password, and host are correct for the new server.

**Email Problems:** Verify DNS MX records are pointing to the new server and that email services are running.

**Missing Files:** Double-check that all directories and files were transferred correctly.

## Conclusion

Migrating cPanel servers doesn't have to be a nightmare. By meticulously planning, leveraging cPanel's built-in tools, and thoroughly verifying after the transfer, you can ensure a smooth transition with minimal disruption. Happy migrating!`,
    category: 'guides',
    date: '2025-01-14',
    author: 'Cpanelforless Team',
    readTime: '12 min read',
    image: migrationImage,
    isImage: true
  },
  {
    id: 8,
    slug: 'boost-cpanel-server-speed-security-2026',
    title: 'Boost Your cPanel Server: A 2026 Guide to Speed & Security',
    excerpt: 'Learn essential steps to optimize your cPanel server for peak performance and bulletproof security in 2026, including Apache/LiteSpeed optimization, caching strategies, and security hardening.',
      content: `In today's fast-paced digital world, website speed isn't just a luxury – it's a necessity for SEO, user experience, and conversion rates. Likewise, robust security is non-negotiable. If you're running a cPanel server, you have powerful tools at your fingertips to ensure both.

This guide will walk you through essential steps to optimize your cPanel server for peak performance and bulletproof security in 2026.

## 1. Optimize Apache/LiteSpeed & PHP Settings

Your web server and PHP configuration are the heart of your website's performance.

**Apache vs. LiteSpeed:** While Apache is standard, consider LiteSpeed Web Server Enterprise for significant speed gains, especially with WordPress sites. cPanel integrates seamlessly with LiteSpeed via their WHM plugin.

**PHP Version & Extensions:** Always run the latest stable PHP version (currently PHP 8.x). In WHM, navigate to Software > MultiPHP Manager to set default versions and Software > EasyApache 4 to install crucial extensions like opcache for caching compiled PHP code.

**PHP-FPM:** Enable PHP-FPM (FastCGI Process Manager) via MultiPHP Manager. This improves resource handling and performance for concurrent requests compared to older PHP handlers like mod_php.

## 2. Implement Caching at Multiple Levels

Caching reduces the load on your server and speeds up content delivery.

**Server-Side Caching (LiteSpeed Cache, Varnish):** If using LiteSpeed, activate LiteSpeed Cache (LSCache) for dynamic content. For Apache users, explore solutions like Varnish Cache (requires more advanced setup) or Nginx as a reverse proxy for static content caching.

**cPanel Site Software Caching:** For popular CMS like WordPress, use plugins like LiteSpeed Cache (LSCache), WP Rocket, or W3 Total Cache to optimize database queries, minify CSS/JS, and leverage browser caching.

**CDN Integration:** Integrate a Content Delivery Network (CDN) like Cloudflare or KeyCDN. CDNs cache your static assets (images, CSS, JS) on edge servers globally, delivering content faster to users based on their geographic location and significantly reducing server load.

## 3. Harden Your Server Security

Neglecting security can lead to disastrous consequences.

**Firewall (CSF/LFD):** Install and configure ConfigServer Security & Firewall (CSF) with Login Failure Daemon (LFD). This powerful tool provides IP blocking, port control, and brute-force protection. Regularly review its logs.

**Mod_Security:** Enable Mod_Security (via WHM > Security Center) with a robust rule set (like OWASP CRS). It acts as a Web Application Firewall (WAF) to protect against common web attacks such as SQL injection and XSS.

**Automatic Updates:** Configure cPanel's Automatic Updates (WHM > cPanel > Upgrade to Latest Version) for both cPanel and your operating system (e.g., AlmaLinux, Rocky Linux) to ensure you always have the latest security patches.

**Regular Backups:** While not strictly security hardening, robust backup policies are your last line of defense. Use cPanel's Backup Configuration to schedule daily remote backups to a separate server or cloud storage.

**Root Login:** Disable direct root login via SSH. Instead, log in as a regular user and then su - or sudo to root. Use strong, complex passwords and SSH Key Authentication instead of passwords for all users.

## 4. Monitor Resources and Logs

An optimized server is a monitored server.

**WHM Monitoring:** Use WHM's built-in Process Manager, Apache Status, and Service Status to identify resource hogs or failing services.

**Log Files:** Regularly review logs (/var/log/apache2/error_log, /var/log/messages, /var/log/secure) for errors, suspicious activity, or performance bottlenecks. Tools like Logaholic can help visualize this data.

## Conclusion

Optimizing your cPanel server is an ongoing process, not a one-time task. By regularly applying these performance and security best practices, you'll provide a faster, more reliable, and more secure hosting environment for all your websites.`,
      category: 'guides',
      date: '2025-01-14',
      author: 'Cpanelforless Team',
      readTime: '10 min read',
      image: serverOptimizationImage,
      isImage: true
    },
    {
      id: 7,
      slug: 'mastering-cpanel-licensing-2026-pricing-setup-security',
      title: 'Mastering cPanel Licensing in 2026: Pricing, Setup, and Security',
      excerpt: 'Everything you need to know about cPanel licensing in 2026, including pricing tiers, verification methods, free trials, and security warnings.',
      content: `Managing a server can be a complex task, but for decades, cPanel & WHM has been the industry standard for making web hosting accessible. However, with the 2026 price adjustments and new security protocols, staying informed is more important than ever.

Whether you are a freelancer with one site or an agency managing hundreds, here is everything you need to know about cPanel licensing today.

## 1. Understanding the 2026 Pricing Tiers

cPanel has moved toward an account-based pricing model. As of January 2026, the primary tiers for Cloud/VPS environments are:

**cPanel Admin:** Designed for growing pros, supporting up to 5 accounts.

**cPanel Pro:** The "sweet spot" for agencies, supporting up to 30 accounts.

**cPanel Premier:** For enterprise-level needs, starting at 100 accounts with a small per-account fee for anything beyond that.

**Pro Tip:** Always audit your active accounts. Deleting unused or "ghost" accounts can often drop you into a lower, more affordable pricing tier.

## 2. How to Verify Your cPanel License

Before you start troubleshooting server errors, you must ensure your license is active. If you see a "License File Expired" message, don't panic. You can verify your status in two ways:

**Online Verification:** Visit the official cPanel Verification page and enter your server's public IP address. It will show you the exact status and history of the license.

**Command Line Refresh:** If you've just renewed your license but the server hasn't updated, run the following command as the root user:

\`\`\`
# /usr/local/cpanel/cpkeyclt
\`\`\`

This forces the server to check in with cPanel's licensing servers and sync your status.

## 3. The 15-Day Free Trial: Start Without Risk

If you are setting up a brand-new server, you don't have to pay immediately. cPanel offers a 15-day free trial for new installations.

**No Credit Card Required:** You can explore the full feature set—from the WP Toolkit to automated backups—without an upfront commitment.

**Easy Activation:** During the initial WHM setup, you'll be prompted to log into the cPanel Store to claim your trial.

## 4. A Warning on "Cracked" or "Nulled" Licenses

It can be tempting to use "cheap" or "shared" licenses found on third-party forums, but the risks far outweigh the savings.

**Security Backdoors:** Most cracked licenses contain malware that gives hackers root access to your server.

**No Updates:** You miss out on critical security patches, leaving your clients' data vulnerable.

**Legal Risks:** Using unauthorized software can lead to your hosting provider suspending your entire server without notice.

## Conclusion

cPanel remains the most powerful tool for web management, provided you use it correctly. By choosing the right tier, verifying your IP regularly, and avoiding risky "nulled" versions, you ensure a stable environment for your websites.

Need help setting up your first cPanel server? We can provide a step-by-step guide on installing AlmaLinux and cPanel for your next project!`,
      category: 'guides',
      date: '2025-01-14',
      author: 'Cpanelforless Team',
      readTime: '8 min read',
      image: blog1Image,
      isImage: true
    }
  ]

const Blog = () => {
  const [selectedCategory, setSelectedCategory] = useState('all')

  const categories = [
    { id: 'all', name: 'All Posts' },
    { id: 'guides', name: 'Guides' },
    { id: 'features', name: 'Features' },
    { id: 'business', name: 'Business' },
    { id: 'trends', name: 'Trends' }
  ]

  const filteredPosts = selectedCategory === 'all' 
    ? blogPosts 
    : blogPosts.filter(post => post.category === selectedCategory)

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section 
        className="relative text-white py-12 sm:py-16 md:py-20 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bannerImage})` }}
      >
        {/* Overlay for better text readability */}
        <div className="absolute inset-0 bg-black bg-opacity-40"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 px-2">Blog</h1>
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl opacity-90 max-w-2xl mx-auto px-2">
            Insights, guides, and tips about cPanel licenses, web hosting, and running a successful hosting business
          </p>
        </div>
      </section>

      {/* Blog Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Category Filter */}
        <div className="mb-8 flex flex-wrap gap-3 justify-center">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`px-6 py-2 rounded-full font-semibold transition-all ${
                selectedCategory === category.id
                  ? 'bg-primary text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:bg-gray-100 shadow-md'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        {/* Blog Posts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPosts.map((post) => (
            <Link
              key={post.id}
              to={`/blog/${post.slug}`}
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 group block"
            >
              {post.isImage ? (
                <div className="w-full h-48 overflow-hidden">
                  <img 
                    src={post.image} 
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                </div>
              ) : null}
              <div className="p-6">
                {!post.isImage && (
                  <div className="text-3xl sm:text-4xl md:text-5xl mb-4 text-center group-hover:scale-110 transition-transform duration-300">
                    {post.image}
                  </div>
                )}
                <div className="flex items-center gap-3 mb-3">
                  <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold">
                    {categories.find(cat => cat.id === post.category)?.name}
                  </span>
                  <span className="text-gray-500 text-sm">{post.readTime}</span>
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors line-clamp-2">
                  {post.title}
                </h2>
                <p className="text-gray-600 mb-4 line-clamp-3">
                  {post.excerpt}
                </p>
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <span>{formatDate(post.date)}</span>
                  <span className="text-primary font-semibold group-hover:text-orange-600 transition-colors flex items-center gap-1">
                    Read More
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* CTA Section */}
        <div className="mt-8 sm:mt-12 md:mt-16 bg-gradient-to-r from-primary to-orange-600 rounded-2xl p-6 sm:p-8 md:p-12 text-white text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">Ready to Get Started?</h2>
          <p className="text-base sm:text-lg md:text-xl mb-6 sm:mb-8 opacity-90 max-w-2xl mx-auto px-2">
            Get your cPanel license today and start managing your hosting infrastructure with confidence.
          </p>
          <Link
            to="/pricing"
            className="inline-block bg-white text-primary px-8 py-4 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
          >
            View Pricing Plans
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Blog

