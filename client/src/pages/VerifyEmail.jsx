import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const VerifyEmail = () => {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('verifying') // 'verifying', 'success', 'error'
  const [message, setMessage] = useState('')
  const { verifyEmail, resendVerification } = useAuth()
  const navigate = useNavigate()
  const [resendLoading, setResendLoading] = useState(false)
  const [resendMessage, setResendMessage] = useState('')

  const token = searchParams.get('token')
  const email = searchParams.get('email')

  useEffect(() => {
    const verify = async () => {
      if (!token || !email) {
        setStatus('error')
        setMessage('Invalid verification link. Please request a new one.')
        return
      }

      const result = await verifyEmail(token, email)

      if (result.success) {
        setStatus('success')
        setMessage('Your email has been verified successfully!')
        // Redirect to dashboard after 2 seconds
        setTimeout(() => {
          navigate('/dashboard')
        }, 2000)
      } else {
        setStatus('error')
        setMessage(result.message || 'Verification failed. Please try again.')
      }
    }

    verify()
  }, [token, email, verifyEmail, navigate])

  const handleResendVerification = async () => {
    if (!email) return
    setResendLoading(true)
    setResendMessage('')
    const result = await resendVerification(email)
    if (result.success) {
      setResendMessage('Verification email sent! Please check your inbox.')
    } else {
      setResendMessage(result.message || 'Failed to resend. Please try again.')
    }
    setResendLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 text-center">
        {status === 'verifying' && (
          <>
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900">Verifying your email...</h2>
            <p className="text-gray-600">Please wait while we verify your email address.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900">Email Verified!</h2>
            <p className="text-gray-600">{message}</p>
            <p className="text-sm text-gray-500">Redirecting to dashboard...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900">Verification Failed</h2>
            <p className="text-gray-600">{message}</p>
            
            {email && (
              <div className="space-y-4">
                {resendMessage && (
                  <div className={`px-4 py-3 rounded ${resendMessage.includes('sent') ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                    {resendMessage}
                  </div>
                )}
                <button
                  onClick={handleResendVerification}
                  disabled={resendLoading}
                  className="text-primary hover:text-primary/80 font-medium disabled:opacity-50"
                >
                  {resendLoading ? 'Sending...' : 'Request a new verification link'}
                </button>
              </div>
            )}
            
            <div className="pt-4 space-x-4">
              <Link
                to="/login"
                className="inline-block px-4 py-2 border border-primary text-primary rounded-md hover:bg-primary hover:text-white transition-colors"
              >
                Go to Login
              </Link>
              <Link
                to="/signup"
                className="inline-block px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default VerifyEmail


