
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Clapperboard,
  Eye,
  EyeOff,
  LoaderCircle,
  X,
} from 'lucide-react'
import '../styles/AuthModal.css'

export type AuthSession = {
  token: string
  email: string
  name: string
  role: string
}

type AuthModalProps = {
  onClose: () => void
  onAuthenticated: (session: AuthSession) => void
}

type AuthMode = 'login' | 'register'

export default function AuthModal({
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [otpStep, setOtpStep] = useState(false)
  const [resendCountdown, setResendCountdown] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (resendCountdown <= 0) return

    const timer = window.setTimeout(() => {
      setResendCountdown((previous) => previous - 1)
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [resendCountdown])

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setOtpStep(false)
    setOtp('')
    setError('')
    setSuccess('')
  }

  const getErrorMessage = (data: unknown, fallback: string) => {
    if (typeof data === 'string' && data.trim()) return data

    if (data && typeof data === 'object') {
      const response = data as Record<string, unknown>

      if (typeof response.detail === 'string') return response.detail
      if (typeof response.message === 'string') return response.message
      if (typeof response.error === 'string') return response.error
      if (typeof response.title === 'string') return response.title
    }

    return fallback
  }

  const postRequest = async (endpoint: string, payload: object) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const responseText = await response.text()
    let data: unknown = responseText

    try {
      data = responseText ? JSON.parse(responseText) : null
    } catch {
      // The backend may return plain text.
    }

    if (!response.ok) {
      throw new Error(
        getErrorMessage(data, 'Something went wrong. Please try again.'),
      )
    }

    return data
  }

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (otpStep) {
        const data = await postRequest(
          '/api/v1/auth/verify-email',
          {
            email: email.trim(),
            otp,
          },
        )

        setOtpStep(false)
        setOtp('')
        setMode('login')
        setPassword('')

        setSuccess(
          typeof data === 'string' && data.trim()
            ? data
            : 'Email verified successfully. You can now sign in.',
        )

        return
      }

      if (mode === 'register') {
        const data = await postRequest(
          '/api/v1/auth/register',
          {
            name: name.trim(),
            email: email.trim(),
            password,
          },
        )

        setOtpStep(true)
        setOtp('')
        setResendCountdown(60)
        setPassword('')

        setSuccess(
          typeof data === 'string' && data.trim()
            ? data
            : 'Verification OTP sent. Check your email.',
        )

        return
      }

      const data = await postRequest(
        '/api/v1/auth/login',
        {
          email: email.trim(),
          password,
        },
      )

      const authData = data as AuthSession

      if (
        !authData?.token ||
        !authData?.email ||
        !authData?.name ||
        !authData?.role
      ) {
        throw new Error('The server returned an invalid login response.')
      }

      onAuthenticated({
        token: authData.token,
        email: authData.email,
        name: authData.name,
        role: authData.role,
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to CineBook. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const data = await postRequest(
        '/api/v1/auth/resend-otp',
        {
          email: email.trim(),
        },
      )

      setResendCountdown(60)

      setSuccess(
        typeof data === 'string' && data.trim()
          ? data
          : 'A new OTP has been sent to your email.',
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to resend OTP. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-backdrop" onClick={onClose}>
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="auth-close"
          type="button"
          onClick={onClose}
          aria-label="Close authentication"
        >
          <X size={19} />
        </button>

        <div className="auth-brand-icon">
          <Clapperboard size={25} />
        </div>

        <div className="auth-kicker">WELCOME TO CINEBOOK</div>

        <h2 id="auth-title">
          {otpStep ? (
            <>Verify your <span>email.</span></>
          ) : mode === 'login' ? (
            <>Your next movie night <span>starts here.</span></>
          ) : (
            <>Join the <span>experience.</span></>
          )}
        </h2>

        <p className="auth-description">
          {otpStep
            ? `Enter the 6-digit verification code sent to ${email}.`
            : mode === 'login'
              ? 'Sign in to continue your cinema experience.'
              : 'Create your account and make every movie night count.'}
        </p>

        {!otpStep && (
          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => switchMode('login')}
            >
              Sign in
            </button>

            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => switchMode('register')}
            >
              Create account
            </button>
          </div>
        )}

        {error && <div className="auth-message auth-error">{error}</div>}

        {success && (
          <div className="auth-message auth-success">{success}</div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {otpStep ? (
            <label>
              Verification code
              <input
                type="text"
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="Enter 6-digit OTP"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                autoFocus
              />
            </label>
          ) : (
            <>
              {mode === 'register' && (
                <label>
                  Full name
                  <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your name"
                    maxLength={100}
                    autoComplete="name"
                    required
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  maxLength={150}
                  autoComplete="email"
                  required
                />
              </label>

              <label>
                Password
                <div className="auth-password-field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={
                      mode === 'register'
                        ? 'At least 8 characters'
                        : 'Enter your password'
                    }
                    minLength={mode === 'register' ? 8 : undefined}
                    maxLength={72}
                    autoComplete={
                      mode === 'register'
                        ? 'new-password'
                        : 'current-password'
                    }
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </label>
            </>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading || (otpStep && otp.length !== 6)}
          >
            {loading ? (
              <>
                <LoaderCircle className="auth-spinner" size={17} />
                Please wait...
              </>
            ) : (
              <>
                {otpStep
                  ? 'Verify email'
                  : mode === 'login'
                    ? 'Sign in to CineBook'
                    : 'Create account'}
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        {otpStep && (
          <div className="auth-footer">
            <button
              type="button"
              disabled={loading || resendCountdown > 0}
              onClick={handleResendOtp}
            >
              {resendCountdown > 0
                ? `Resend OTP in ${resendCountdown}s`
                : 'Resend verification code'}
            </button>
            <br>
            </br>
            <br>
                        </br>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setOtpStep(false)
                setOtp('')
                setError('')
                setSuccess('')
                setMode('register')
              }}
            >
              Change registration details
            </button>
          </div>
        )}

        {!otpStep && (
          <div className="auth-footer">
            Secure role-based authentication
          </div>
        )}
      </section>
    </div>
  )
}
