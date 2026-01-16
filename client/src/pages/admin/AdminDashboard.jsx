import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../config/api'

const AdminDashboard = () => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get('/api/admin/stats', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.data.success) {
        setStats(response.data.stats)
      } else {
        setError('Failed to load statistics')
      }
    } catch (err) {
      console.error('Error fetching stats:', err)
      if (err.response) {
        // Server responded with error
        if (err.response.status === 401 || err.response.status === 403) {
          setError('Unauthorized. Please login again.')
          logout()
          navigate('/login')
        } else {
          setError(`Error: ${err.response.data?.message || `Server error (${err.response.status})`}`)
        }
      } else if (err.request) {
        // Request made but no response
        setError('Cannot connect to server. Please make sure the backend server is running on port 5000.')
      } else {
        // Something else happened
        setError('Error loading dashboard statistics')
      }
    } finally {
      setLoading(false)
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

  const statCards = [
    {
      title: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: '👥',
      color: 'bg-blue-500',
      link: '/admin/users'
    },
    {
      title: 'Total Orders',
      value: stats?.totalOrders || 0,
      icon: '🛒',
      color: 'bg-green-500',
      link: '/admin/orders'
    },
    {
      title: 'Active Licenses',
      value: stats?.activeLicenses || 0,
      icon: '🔑',
      color: 'bg-yellow-500',
      link: '/admin/licenses',
      subtitle: stats?.licensesFromSubscriptions > 0 || stats?.licensesFromOneTime > 0 
        ? `${stats?.licensesFromSubscriptions || 0} from subscriptions, ${stats?.licensesFromOneTime || 0} one-time`
        : null
    },
    {
      title: 'Active Subscriptions',
      value: stats?.activeSubscriptions || 0,
      icon: '📅',
      color: 'bg-purple-500',
      link: '/admin/subscriptions'
    },
    {
      title: 'Total Revenue',
      value: `$${(stats?.totalRevenue || 0).toLocaleString()}`,
      icon: '💰',
      color: 'bg-indigo-500',
      link: '/admin/orders'
    },
    {
      title: 'Pending Orders',
      value: stats?.pendingOrders || 0,
      icon: '⏳',
      color: 'bg-orange-500',
      link: '/admin/orders?status=pending'
    },
    {
      title: 'Recent Orders (7d)',
      value: stats?.recentOrders || 0,
      icon: '📊',
      color: 'bg-pink-500',
      link: '/admin/orders'
    },
    {
      title: 'Revenue (30d)',
      value: `$${(stats?.recentRevenue || 0).toLocaleString()}`,
      icon: '📈',
      color: 'bg-teal-500',
      link: '/admin/orders'
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">Welcome back, {user?.name || user?.email}</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <div
              key={index}
              onClick={() => navigate(stat.link)}
              className="bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  {stat.subtitle && (
                    <p className="text-xs text-gray-500 mt-1">{stat.subtitle}</p>
                  )}
                </div>
                <div className={`${stat.color} rounded-full p-3 text-2xl flex-shrink-0 ml-4`}>
                  {stat.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <button
              onClick={() => navigate('/admin/users')}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
            >
              Manage Users
            </button>
            <button
              onClick={() => navigate('/admin/orders')}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
            >
              View Orders
            </button>
            <button
              onClick={() => navigate('/admin/licenses')}
              className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition"
            >
              Manage Licenses
            </button>
            <button
              onClick={() => navigate('/admin/subscriptions')}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition"
            >
              Manage Subscriptions
            </button>
            <button
              onClick={() => navigate('/admin/internal-licenses')}
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition"
            >
              Internal Licenses
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard

