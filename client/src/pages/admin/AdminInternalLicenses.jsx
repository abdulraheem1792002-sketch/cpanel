import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../config/api'
import { getProductName } from '../../utils/productUtils'

const AdminInternalLicenses = () => {
  const [licenses, setLicenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 })
  const [statusFilter, setStatusFilter] = useState('')
  const [stats, setStats] = useState(null)
  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [registerLoading, setRegisterLoading] = useState(false)
  const [registerForm, setRegisterForm] = useState({
    product: 'admin',
    ipAddress: '',
    userEmail: '',
    adminNotes: ''
  })
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelLicenseId, setCancelLicenseId] = useState(null)
  const [cancelLicenseInfo, setCancelLicenseInfo] = useState(null)
  const [cancelLoading, setCancelLoading] = useState(false)
  const { logout, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    fetchLicenses()
    fetchStats()
  }, [page, statusFilter])

  const fetchLicenses = async () => {
    try {
      setLoading(true)
      setError('')
      const token = localStorage.getItem('token')
      const params = { page, limit: 20 }
      if (statusFilter) params.status = statusFilter

      const response = await api.get('/api/admin/internal-licenses', {
        params,
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.data.success) {
        setLicenses(response.data.licenses)
        setPagination(response.data.pagination)
      } else {
        setError('Failed to load licenses')
      }
    } catch (err) {
      console.error('Error fetching licenses:', err)
      setError(err.response?.data?.message || 'Error loading licenses')
      if (err.response?.status === 401 || err.response?.status === 403) {
        logout()
        navigate('/login')
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get('/api/admin/internal-licenses/stats', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.data.success) {
        setStats(response.data.stats)
      }
    } catch (err) {
      console.error('Error fetching stats:', err)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setRegisterLoading(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('token')
      const response = await api.post(
        '/api/admin/internal-licenses/register',
        registerForm,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (response.data.success) {
        setSuccess('License registered successfully!')
        setShowRegisterModal(false)
        setRegisterForm({
          product: 'admin',
          ipAddress: '',
          userEmail: '',
          adminNotes: ''
        })
        fetchLicenses()
        fetchStats()
      } else {
        setError(response.data.message || 'Failed to register license')
      }
    } catch (err) {
      console.error('Error registering license:', err)
      setError(err.response?.data?.message || 'Error registering license')
    } finally {
      setRegisterLoading(false)
    }
  }

  const handleCancel = (licenseId, licenseInfo) => {
    setCancelLicenseId(licenseId)
    setCancelLicenseInfo(licenseInfo)
    setShowCancelModal(true)
    setError('')
    setSuccess('')
  }

  const confirmCancel = async () => {
    if (!cancelLicenseId) return

    try {
      setCancelLoading(true)
      setError('')
      setSuccess('')
      const token = localStorage.getItem('token')
      const response = await api.delete(
        `/api/admin/internal-licenses/${cancelLicenseId}/cancel`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (response.data.success) {
        setSuccess('License cancelled successfully!')
        setShowCancelModal(false)
        setCancelLicenseId(null)
        setCancelLicenseInfo(null)
        fetchLicenses()
        fetchStats()
      } else {
        setError(response.data.message || 'Failed to cancel license')
      }
    } catch (err) {
      console.error('Error cancelling license:', err)
      setError(err.response?.data?.message || 'Error cancelling license')
    } finally {
      setCancelLoading(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'suspended':
        return 'bg-yellow-100 text-yellow-800'
      case 'expired':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Internal License Management</h1>
            <p className="mt-2 text-gray-600">Register and manage licenses without payment</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowRegisterModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
            >
              + Register New License
            </button>
            <button
              onClick={() => navigate('/admin/dashboard')}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition"
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-600">Total Admin Licenses</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{stats.total}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-green-600 mt-2">{stats.active}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-600">Expired</p>
              <p className="text-2xl font-bold text-red-600 mt-2">{stats.expired}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-600">Suspended</p>
              <p className="text-2xl font-bold text-yellow-600 mt-2">{stats.suspended}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
            {success}
          </div>
        )}

        {/* Filters */}
        <div className="mb-6 flex space-x-4">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        {/* Licenses Table */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="mt-4 text-gray-600">Loading licenses...</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      License Key
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      IP Address
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Registered By
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {licenses.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                        No admin-registered licenses found
                      </td>
                    </tr>
                  ) : (
                    licenses.map((license) => {
                      const licenseId = license.id || license._id;
                      return (
                        <tr key={licenseId} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-mono text-gray-900">{license.licenseKey}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                            {license.product}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                                license.status
                              )}`}
                            >
                              {license.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {license.ipAddress}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {license.registeredBy?.name || license.registeredBy?.email || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(license.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            {license.status === 'active' && (
                              <button
                                onClick={() => handleCancel(licenseId, license)}
                                className="text-red-600 hover:text-red-900"
                              >
                                Cancel
                              </button>
                            )}
                            {license.status !== 'active' && (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="mt-6 flex justify-center items-center space-x-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page === pagination.pages}
                  className="px-4 py-2 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Register License Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Register New License</h2>
            <form onSubmit={handleRegister}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Product Type *
                </label>
                <select
                  value={registerForm.product}
                  onChange={(e) => setRegisterForm({ ...registerForm, product: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="admin">cPanel Admin Cloud</option>
                  <option value="pro">cPanel Pro Cloud</option>
                  <option value="plus">cPanel Plus Cloud</option>
                  <option value="premier">cPanel Premier Cloud</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  IP Address *
                </label>
                <input
                  type="text"
                  value={registerForm.ipAddress}
                  onChange={(e) => setRegisterForm({ ...registerForm, ipAddress: e.target.value })}
                  placeholder="192.168.1.1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <p className="mt-1 text-xs text-gray-500">IPv4 address format required</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  User Email (Optional)
                </label>
                <input
                  type="email"
                  value={registerForm.userEmail}
                  onChange={(e) => setRegisterForm({ ...registerForm, userEmail: e.target.value })}
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">Associate this license with a user account</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Notes (Optional)
                </label>
                <textarea
                  value={registerForm.adminNotes}
                  onChange={(e) => setRegisterForm({ ...registerForm, adminNotes: e.target.value })}
                  placeholder="Internal notes about this license..."
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowRegisterModal(false)
                    setRegisterForm({
                      product: 'admin',
                      ipAddress: '',
                      userEmail: '',
                      adminNotes: ''
                    })
                    setError('')
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registerLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {registerLoading ? 'Registering...' : 'Register License'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel License Confirmation Modal */}
      {showCancelModal && cancelLicenseInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Cancel License</h2>
            <div className="mb-4">
              <p className="text-gray-700 mb-2">
                Are you sure you want to cancel this license? This action cannot be undone.
              </p>
              <div className="bg-gray-50 p-3 rounded mt-3">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">License Key:</span> {cancelLicenseInfo.licenseKey}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-semibold">Product:</span> {getProductName(cancelLicenseInfo.product)}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-semibold">IP Address:</span> {cancelLicenseInfo.ipAddress}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
                {error}
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setShowCancelModal(false)
                  setCancelLicenseId(null)
                  setCancelLicenseInfo(null)
                  setError('')
                }}
                disabled={cancelLoading}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                No, Keep License
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancelLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {cancelLoading ? 'Cancelling...' : 'Yes, Cancel License'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminInternalLicenses

