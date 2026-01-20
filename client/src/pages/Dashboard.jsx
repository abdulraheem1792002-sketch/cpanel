import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../config/api'
import { getProductName } from '../utils/productUtils'

// Modal Component
const Modal = ({ isOpen, onClose, title, children, type = 'info' }) => {
  if (!isOpen) return null

  const bgColors = {
    info: 'bg-blue-50 border-blue-200',
    success: 'bg-green-50 border-green-200',
    warning: 'bg-yellow-50 border-yellow-200',
    error: 'bg-red-50 border-red-200',
    confirm: 'bg-white border-gray-200'
  }

  const iconColors = {
    info: 'text-blue-500',
    success: 'text-green-500',
    warning: 'text-yellow-500',
    error: 'text-red-500',
    confirm: 'text-orange-500'
  }

  const icons = {
    info: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    success: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    warning: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    error: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    confirm: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div 
          className={`relative w-full max-w-md transform overflow-hidden rounded-2xl border ${bgColors[type]} p-6 shadow-xl transition-all`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Icon and Title */}
          <div className="flex items-center gap-3 mb-4">
            <div className={iconColors[type]}>
              {icons[type]}
            </div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          </div>

          {/* Content */}
          <div className="text-gray-600">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

// Confirmation Modal Component
const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', cancelText = 'Cancel', type = 'warning', loading = false }) => {
  if (!isOpen) return null

  const buttonColors = {
    warning: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
    info: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
    success: 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div 
          className="relative w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 shadow-xl transition-all"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Icon */}
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 mb-4">
            <svg className="h-6 w-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">{title}</h3>

          {/* Message */}
          <p className="text-gray-600 text-center mb-6">{message}</p>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-colors disabled:opacity-50"
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 px-4 py-2.5 text-sm font-medium text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors disabled:opacity-50 ${buttonColors[type]}`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </span>
              ) : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const Dashboard = () => {
  const { user, token } = useAuth()
  const [subscriptions, setSubscriptions] = useState([])
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('subscriptions')
  const [actionLoading, setActionLoading] = useState(null)
  const [subscriptionViewMode, setSubscriptionViewMode] = useState('card') // 'card' or 'table'

  // Modal states
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, subscriptionId: null, action: null })
  const [notificationModal, setNotificationModal] = useState({ isOpen: false, type: 'info', title: '', message: '' })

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

      const [subscriptionsRes, ordersRes, statsRes] = await Promise.all([
        api.get('/api/dashboard/subscriptions', { headers }),
        api.get('/api/dashboard/orders', { headers }),
        api.get('/api/dashboard/stats', { headers })
      ])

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

  const showNotification = (type, title, message) => {
    setNotificationModal({ isOpen: true, type, title, message })
  }

  const openCancelConfirmation = (subscriptionId) => {
    setConfirmModal({ isOpen: true, subscriptionId, action: 'cancel' })
  }

  const openReactivateConfirmation = (subscriptionId, isFullyCancelled = false) => {
    setConfirmModal({ isOpen: true, subscriptionId, action: 'reactivate', isFullyCancelled })
  }

  const handleConfirmAction = async () => {
    const { subscriptionId, action } = confirmModal
    
    setActionLoading(subscriptionId)
    setConfirmModal({ isOpen: false, subscriptionId: null, action: null })

    try {
      if (action === 'cancel') {
        const response = await api.post(`/api/subscription/cancel/${subscriptionId}`, {}, {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (response.data.success) {
          showNotification('success', 'Subscription Cancelled', 'Your subscription has been cancelled. Your license will remain active until the end of the current billing period.')
          fetchData()
        } else {
          showNotification('error', 'Cancellation Failed', response.data.message || 'Failed to cancel subscription. Please try again.')
        }
      } else if (action === 'reactivate') {
        const response = await api.post(`/api/subscription/reactivate/${subscriptionId}`, {}, {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (response.data.success) {
          showNotification('success', 'Subscription Reactivated', 'Your subscription has been reactivated. It will continue to renew automatically.')
          fetchData()
        } else {
          showNotification('error', 'Reactivation Failed', response.data.message || 'Failed to reactivate subscription. Please try again.')
        }
      }
    } catch (error) {
      console.error(`Error ${action}ing subscription:`, error)
      showNotification('error', 'Error', error.response?.data?.message || error.message || 'An unexpected error occurred. Please try again.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDownloadInvoice = async (subscriptionId) => {
    try {
      const response = await api.get(`/api/subscription/invoice/${subscriptionId}/download`, {
        headers: { 'Authorization': `Bearer ${token}` },
        responseType: 'blob'
      })

      // Create blob and download
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `invoice-${subscriptionId}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading invoice:', error)
      showNotification('error', 'Download Failed', error.response?.data?.message || 'Failed to download invoice. Please try again.')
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
      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, subscriptionId: null, action: null, isFullyCancelled: false })}
        onConfirm={handleConfirmAction}
        title={confirmModal.action === 'cancel' ? 'Cancel Subscription?' : 'Reactivate Subscription?'}
        message={
          confirmModal.action === 'cancel'
            ? 'Are you sure you want to cancel this subscription? Your license will remain active until the end of the current billing period, but will not renew.'
            : confirmModal.isFullyCancelled
              ? 'Would you like to reactivate this subscription? You will be charged immediately for the new billing period and your license will be reactivated.'
              : 'Would you like to reactivate this subscription? It will resume automatic monthly billing.'
        }
        confirmText={confirmModal.action === 'cancel' ? 'Yes, Cancel' : 'Yes, Reactivate'}
        cancelText="Go Back"
        type={confirmModal.action === 'cancel' ? 'warning' : 'success'}
        loading={actionLoading !== null}
      />

      {/* Notification Modal */}
      <Modal
        isOpen={notificationModal.isOpen}
        onClose={() => setNotificationModal({ isOpen: false, type: 'info', title: '', message: '' })}
        title={notificationModal.title}
        type={notificationModal.type}
      >
        <p>{notificationModal.message}</p>
        <button
          onClick={() => setNotificationModal({ isOpen: false, type: 'info', title: '', message: '' })}
          className="mt-4 w-full px-4 py-2.5 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors"
        >
          OK
        </button>
      </Modal>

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
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h2 className="text-xl font-semibold">My Subscriptions</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Your subscriptions auto-renew monthly. You can cancel anytime and your license will remain active until the end of the billing period.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                    <button
                      onClick={() => setSubscriptionViewMode('card')}
                      className={`p-2 rounded-md transition-colors ${
                        subscriptionViewMode === 'card'
                          ? 'bg-white text-primary shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                      title="Card View"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setSubscriptionViewMode('table')}
                      className={`p-2 rounded-md transition-colors ${
                        subscriptionViewMode === 'table'
                          ? 'bg-white text-primary shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                      title="Table View"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                {subscriptions.length === 0 ? (
                  <p className="text-gray-500">No subscriptions found.</p>
                ) : subscriptionViewMode === 'table' ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IP Address</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Next Payment</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {subscriptions.map((sub) => {
                          const subId = sub.id || sub._id
                          const isLoading = actionLoading === subId
                          return (
                            <tr key={subId}>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-medium text-gray-900">
                                  {getProductName(sub.product)}
                                </div>
                                {sub.licenseKey && (
                                  <div className="text-xs text-gray-500 font-mono truncate max-w-[150px]" title={sub.licenseKey}>
                                    {sub.licenseKey}
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {sub.ipAddress || 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                ${sub.amount?.toFixed(2) || '0.00'}/mo
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  sub.status === 'active'
                                    ? 'bg-green-100 text-green-800'
                                    : sub.status === 'past_due'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {sub.status}
                                  {sub.cancelAtPeriodEnd && ' (Cancelling)'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {sub.cancelAtPeriodEnd 
                                  ? <span className="text-red-600">Cancelled</span>
                                  : new Date(sub.nextBillingDate).toLocaleDateString()
                                }
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <div className="flex items-center gap-3">
                                  <button
                                    onClick={() => handleDownloadInvoice(subId)}
                                    className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                                    title="Download Invoice"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    Invoice
                                  </button>
                                  {sub.status === 'active' && !sub.cancelAtPeriodEnd && (
                                    <button
                                      onClick={() => openCancelConfirmation(subId)}
                                      disabled={isLoading}
                                      className="text-red-600 hover:text-red-800 font-medium disabled:opacity-50"
                                    >
                                      {isLoading ? 'Processing...' : 'Cancel'}
                                    </button>
                                  )}
                                  {sub.cancelAtPeriodEnd && sub.status === 'active' && (
                                    <button
                                      onClick={() => openReactivateConfirmation(subId, false)}
                                      disabled={isLoading}
                                      className="text-green-600 hover:text-green-800 font-medium disabled:opacity-50"
                                    >
                                      {isLoading ? 'Processing...' : 'Reactivate'}
                                    </button>
                                  )}
                                  {(sub.status === 'canceled' || sub.status === 'expired') && (
                                    <button
                                      onClick={() => openReactivateConfirmation(subId, true)}
                                      disabled={isLoading}
                                      className="text-green-600 hover:text-green-800 font-medium disabled:opacity-50"
                                    >
                                      {isLoading ? 'Processing...' : 'Reactivate'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {subscriptions.map((sub) => {
                      const subId = sub.id || sub._id
                      const isLoading = actionLoading === subId
                      return (
                        <div key={subId} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg">
                                {sub.product === 'admin' ? 'cPanel Admin Cloud' : sub.product === 'pro' ? 'cPanel Pro Cloud' : sub.product === 'plus' ? 'cPanel Plus Cloud' : 'cPanel Premier Cloud'} Subscription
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
                            <div className="ml-4 flex flex-col gap-2">
                              <button
                                onClick={() => handleDownloadInvoice(subId)}
                                className="px-4 py-2 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
                                title="Download Invoice"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Download Invoice
                              </button>
                              {sub.status === 'active' && !sub.cancelAtPeriodEnd && (
                                <button
                                  onClick={() => openCancelConfirmation(subId)}
                                  disabled={isLoading}
                                  className="px-4 py-2 text-sm font-medium text-red-600 border border-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                                >
                                  {isLoading ? (
                                    <>
                                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                      </svg>
                                      Processing...
                                    </>
                                  ) : 'Cancel Subscription'}
                                </button>
                              )}
                              {/* Reactivate button for subscriptions set to cancel at period end */}
                              {sub.cancelAtPeriodEnd && sub.status === 'active' && (
                                <button
                                  onClick={() => openReactivateConfirmation(subId, false)}
                                  disabled={isLoading}
                                  className="px-4 py-2 text-sm font-medium text-green-600 border border-green-600 rounded-lg hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                                >
                                  {isLoading ? (
                                    <>
                                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                      </svg>
                                      Processing...
                                    </>
                                  ) : (
                                    <>
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                      </svg>
                                      Reactivate
                                    </>
                                  )}
                                </button>
                              )}
                              {/* Reactivate button for fully cancelled or expired subscriptions */}
                              {(sub.status === 'canceled' || sub.status === 'expired') && (
                                <button
                                  onClick={() => openReactivateConfirmation(subId, true)}
                                  disabled={isLoading}
                                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                                >
                                  {isLoading ? (
                                    <>
                                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                      </svg>
                                      Processing...
                                    </>
                                  ) : (
                                    <>
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                      </svg>
                                      Reactivate Subscription
                                    </>
                                  )}
                                </button>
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
                              {getProductName(order.product)}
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
