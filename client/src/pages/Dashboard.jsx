import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../config/api'

const Dashboard = () => {
  const { user, token } = useAuth()
  const [licenses, setLicenses] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('subscriptions')
  const [cancellingId, setCancellingId] = useState(null)

  useEffect(() => {
    if (token) {
      fetchData()
    }
  }, [token])

  const fetchData = async () => {
    try {
      const headers = {
        'Authorization': `Bearer ${token}`
      }

      const [licensesRes, subscriptionsRes, ordersRes, statsRes] = await Promise.all([
        api.get('/api/dashboard/licenses', { headers }),
        api.get('/api/dashboard/subscriptions', { headers }),
        api.get('/api/dashboard/orders', { headers }),
        api.get('/api/dashboard/stats', { headers })
      ])

      if (licensesRes.data.success) {
        setLicenses(licensesRes.data.licenses)
      }

      if (subscriptionsRes.data.success) {
        setSubscriptions(subscriptionsRes.data.subscriptions)
      }

      if (ordersRes.data.success) {
        setOrders(ordersRes.data.orders)
      }

      if (statsRes.data.success) {
        setStats(statsRes.data.stats)
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCancelSubscription = async (subscriptionId) => {
    if (!confirm('Are you sure you want to cancel this subscription? Your license will remain active until the end of the current billing period.')) {
      return
    }

    setCancellingId(subscriptionId)
    try {
      const response = await api.post(`/api/subscription/cancel/${subscriptionId}`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.data.success) {
        alert('Subscription cancelled successfully. Your license will remain active until the end of the billing period.')
        fetchData() // Refresh data
      } else {
        alert('Failed to cancel subscription: ' + (response.data.message || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error cancelling subscription:', error)
      alert('Error cancelling subscription: ' + (error.response?.data?.message || error.message))
    } finally {
      setCancellingId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-2 text-gray-600">Welcome back, {user?.name || user?.email}!</p>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500">Active Subscriptions</h3>
              <p className="mt-2 text-3xl font-bold text-primary">{stats.activeSubscriptions}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500">Total Orders</h3>
              <p className="mt-2 text-3xl font-bold text-primary">{stats.totalOrders}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500">Active Licenses</h3>
              <p className="mt-2 text-3xl font-bold text-primary">{stats.activeLicenses}</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('subscriptions')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'subscriptions'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                My Subscriptions
              </button>
              <button
                onClick={() => setActiveTab('licenses')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'licenses'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Licenses
              </button>
              <button
                onClick={() => setActiveTab('orders')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'orders'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Orders
              </button>
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'subscriptions' && (
              <div>
                <h2 className="text-xl font-semibold mb-4">My Subscriptions</h2>
                <p className="text-sm text-gray-500 mb-4">
                  Your subscriptions auto-renew monthly. You can cancel anytime and your license will remain active until the end of the billing period.
                </p>
                {subscriptions.length === 0 ? (
                  <p className="text-gray-500">No subscriptions found.</p>
                ) : (
                  <div className="space-y-4">
                    {subscriptions.map((sub) => {
                      const subId = sub.id || sub._id
                      return (
                        <div key={subId} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg">
                                {sub.product === 'admin' ? 'Admin' : 'Pro'} License Subscription
                              </h3>
                              <div className="mt-2 space-y-1">
                                <p className="text-sm">
                                  <span className="font-medium">Amount:</span> ${sub.amount?.toFixed(2) || '0.00'}/month
                                </p>
                                <p className="text-sm">
                                  <span className="font-medium">IP Address:</span> {sub.ipAddress || 'N/A'}
                                </p>
                                <p className="text-sm">
                                  <span className="font-medium">Status:</span>{' '}
                                  <span
                                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                      sub.status === 'active'
                                        ? 'bg-green-100 text-green-800'
                                        : sub.status === 'past_due'
                                        ? 'bg-yellow-100 text-yellow-800'
                                        : 'bg-red-100 text-red-800'
                                    }`}
                                  >
                                    {sub.status}
                                    {sub.cancelAtPeriodEnd && ' (Cancelling)'}
                                  </span>
                                </p>
                                <p className="text-sm">
                                  <span className="font-medium">Current Period:</span>{' '}
                                  {new Date(sub.currentPeriodStart).toLocaleDateString()} -{' '}
                                  {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                                </p>
                                <p className="text-sm">
                                  <span className="font-medium">Next Payment:</span>{' '}
                                  {sub.cancelAtPeriodEnd 
                                    ? <span className="text-red-600">Cancelled - No more charges</span>
                                    : new Date(sub.nextBillingDate).toLocaleDateString()
                                  }
                                </p>
                                {sub.licenseKey && (
                                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                                    <p className="text-sm font-medium text-gray-700">License Key:</p>
                                    <p className="font-mono text-sm text-primary break-all">{sub.licenseKey}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="ml-4">
                              {sub.status === 'active' && !sub.cancelAtPeriodEnd && (
                                <button
                                  onClick={() => handleCancelSubscription(subId)}
                                  disabled={cancellingId === subId}
                                  className="px-4 py-2 text-sm font-medium text-red-600 border border-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {cancellingId === subId ? 'Cancelling...' : 'Cancel Subscription'}
                                </button>
                              )}
                              {sub.cancelAtPeriodEnd && (
                                <span className="px-4 py-2 text-sm font-medium text-gray-500 border border-gray-300 rounded-lg">
                                  Cancellation Scheduled
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'licenses' && (
              <div>
                <h2 className="text-xl font-semibold mb-4">My Licenses</h2>
                {licenses.length === 0 ? (
                  <p className="text-gray-500">No licenses found.</p>
                ) : (
                  <div className="space-y-4">
                    {licenses.map((license) => (
                      <div key={license.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-lg">
                              {license.product === 'admin' ? 'Admin' : 'Pro'} License
                            </h3>
                            <p className="text-sm text-gray-600 mt-1">
                              <span className="font-mono">{license.licenseKey}</span>
                            </p>
                            <div className="mt-2 space-y-1">
                              <p className="text-sm">
                                <span className="font-medium">IP Address:</span> {license.ipAddress}
                              </p>
                              <p className="text-sm">
                                <span className="font-medium">Status:</span>{' '}
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                    license.status === 'active'
                                      ? 'bg-green-100 text-green-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {license.status}
                                </span>
                              </p>
                              {license.isSubscription && (
                                <>
                                  <p className="text-sm">
                                    <span className="font-medium">Next Billing:</span>{' '}
                                    {license.nextBillingDate
                                      ? new Date(license.nextBillingDate).toLocaleDateString()
                                      : 'N/A'}
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div>
                <h2 className="text-xl font-semibold mb-4">My Orders</h2>
                {orders.length === 0 ? (
                  <p className="text-gray-500">No orders found.</p>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div key={order.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg">
                              {order.product === 'admin' ? 'Admin' : 'Pro'} License
                            </h3>
                            <div className="mt-2 space-y-1">
                              <p className="text-sm">
                                <span className="font-medium">Amount:</span> ${order.amount?.toFixed(2) || '0.00'}
                              </p>
                              <p className="text-sm">
                                <span className="font-medium">Payment Status:</span>{' '}
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                    order.paymentStatus === 'completed'
                                      ? 'bg-green-100 text-green-800'
                                      : order.paymentStatus === 'pending'
                                      ? 'bg-yellow-100 text-yellow-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {order.paymentStatus}
                                </span>
                              </p>
                              <p className="text-sm">
                                <span className="font-medium">IP Address:</span> {order.ipAddress}
                              </p>
                              <p className="text-sm">
                                <span className="font-medium">Date:</span>{' '}
                                {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                              {order.licenseKey && (
                                <p className="text-sm mt-2">
                                  <span className="font-medium">License Key:</span>{' '}
                                  <span className="font-mono text-xs">{order.licenseKey}</span>
                                </p>
                              )}
                              {order.emailSent && (
                                <p className="text-sm text-green-600 mt-1">
                                  ✓ Confirmation email sent
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
