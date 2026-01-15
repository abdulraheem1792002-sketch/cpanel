import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showVerificationPrompt, setShowVerificationPrompt] = useState(false)
  const [verificationEmail, setVerificationEmail] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const { login, resendVerification, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const googleButtonRef = useRef(null)
  
  // Get redirect URL from query params
  const redirectUrl = searchParams.get('redirect')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setShowVerificationPrompt(false)
    setResendMessage('')
    setLoading(true)

    const result = await login(email, password)

    if (result.success) {
      // If there's a redirect URL, use it
      if (redirectUrl) {
        navigate(redirectUrl)
      } else {
        // Check user role and redirect accordingly
        const user = JSON.parse(localStorage.getItem('user'))
        if (user && user.role === 'admin') {
          navigate('/admin/dashboard')
        } else {
          navigate('/dashboard')
        }
      }
    } else {
      if (result.requiresVerification) {
        setShowVerificationPrompt(true)
        setVerificationEmail(result.email || email)
      }
      setError(result.message || 'Login failed. Please try again.')
    }

    setLoading(false)
  }

  const handleResendVerification = async () => {
    setResendLoading(true)
    setResendMessage('')
    const result = await resendVerification(verificationEmail)
    if (result.success) {
      setResendMessage('Verification email sent! Please check your inbox.')
    } else {
      setResendMessage(result.message || 'Failed to resend. Please try again.')
    }
    setResendLoading(false)
  }

  const handleGoogleLogin = useCallback(async (credential) => {
    setError('')
    setLoading(true)

    const result = await loginWithGoogle(credential)

    if (result.success) {
      // If there's a redirect URL, use it
      if (redirectUrl) {
        navigate(redirectUrl)
      } else {
        // Check user role and redirect accordingly
        const user = JSON.parse(localStorage.getItem('user'))
        if (user && user.role === 'admin') {
          navigate('/admin/dashboard')
        } else {
          navigate('/dashboard')
        }
      }
    } else {
      setError(result.message || 'Google login failed. Please try again.')
    }

    setLoading(false)
  }, [loginWithGoogle, navigate, redirectUrl])

  // Initialize Google Sign-In button
  useEffect(() => {
    // Clear any existing content first
    if (googleButtonRef.current) {
      googleButtonRef.current.innerHTML = ''
    }

    const initializeGoogleSignIn = () => {
      if (window.google && googleButtonRef.current && import.meta.env.VITE_GOOGLE_CLIENT_ID) {
        // Check if button is already rendered
        if (googleButtonRef.current.children.length > 0) {
          return
        }

        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              handleGoogleLogin(response.credential)
            } else {
              console.error('Google Sign-In: No credential received')
              setError('Google Sign-In failed. Please try again.')
            }
          },
          error_callback: (error) => {
            console.error('Google Sign-In error:', error)
            setError('Google Sign-In error. Please try again.')
          }
        })

        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          width: 300,
          text: 'signin_with',
          locale: 'en',
          shape: 'rectangular'
        })
      }
    }

    // Check if Google script is already loaded
    if (window.google) {
      initializeGoogleSignIn()
    } else {
      // Wait for Google script to load
      const checkGoogle = setInterval(() => {
        if (window.google) {
          clearInterval(checkGoogle)
          initializeGoogleSignIn()
        }
      }, 100)

      // Cleanup interval after 10 seconds
      setTimeout(() => clearInterval(checkGoogle), 10000)
    }

    // Cleanup function
    return () => {
      if (googleButtonRef.current) {
        googleButtonRef.current.innerHTML = ''
      }
    }
  }, [handleGoogleLogin])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Or{' '}
            <Link
              to={redirectUrl ? `/signup?redirect=${encodeURIComponent(redirectUrl)}` : '/signup'}
              className="font-medium text-primary hover:text-primary/80"
            >
              create a new account
            </Link>
          </p>
          {redirectUrl === '/checkout' && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800 text-center">
                Please sign in to complete your checkout
              </p>
            </div>
          )}
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          {showVerificationPrompt && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800 mb-3">
                Your email hasn't been verified yet. Please check your inbox for the verification link.
              </p>
              {resendMessage && (
                <p className={`text-sm mb-2 ${resendMessage.includes('sent') ? 'text-green-700' : 'text-red-700'}`}>
                  {resendMessage}
                </p>
              )}
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendLoading}
                className="text-sm text-primary hover:text-primary/80 font-medium disabled:opacity-50"
              >
                {resendLoading ? 'Sending...' : 'Resend verification email'}
              </button>
            </div>
          )}
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-primary focus:border-primary focus:z-10 sm:text-sm"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-primary focus:border-primary focus:z-10 sm:text-sm"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>

          <div className="text-center">
            <Link
              to="/forgot-password"
              className="text-sm text-primary hover:text-primary/80 font-medium"
            >
              Forgot your password?
            </Link>
          </div>
        </form>

        <div className="mt-8">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-gray-50 text-gray-500">Or continue with</span>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex justify-center">
              <div ref={googleButtonRef} className="w-full max-w-[300px]"></div>
            </div>
            {!import.meta.env.VITE_GOOGLE_CLIENT_ID && (
              <p className="mt-3 text-xs text-center text-gray-500">
                Google login is not configured. Please set VITE_GOOGLE_CLIENT_ID environment variable.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login

