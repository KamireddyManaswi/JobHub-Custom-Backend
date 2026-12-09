
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  GoogleOAuthProvider,
  GoogleLogin,
} from "@react-oauth/google";

function LoginContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const navigate = useNavigate();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Redirect according to the user's JobHub role.
  const redirectUser = (user, token) => {
    if (!token || !user) {
      throw new Error("Login response is missing user details.");
    }

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));

    if (user.role === "jobSeeker") {
      navigate("/job-seeker");
    } else if (user.role === "employer") {
      navigate("/employer");
    } else {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      throw new Error("Invalid user role.");
    }
  };

  // Normal email/password login.
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email.");
      return;
    }

    if (!emailRegex.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to sign in.");
      }

      redirectUser(data.user, data.token);

    } catch (err) {
      console.error("Login failed:", err);

      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to the server. Make sure your backend is running on port 5000."
          : err.message || "Unable to sign in."
      );
    } finally {
      setLoading(false);
    }
  };

  // Google login.
  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");

    try {
      setGoogleLoading(true);

      const googleIdToken = credentialResponse.credential;

      if (!googleIdToken) {
        throw new Error("Google did not return an authentication token.");
      }

      const response = await fetch(
        "http://localhost:5000/api/auth/google",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            credential: googleIdToken,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Google sign-in failed.");
      }

      redirectUser(data.user, data.token);

    } catch (err) {
      console.error("Google login failed:", err);

      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to the backend."
          : err.message || "Google sign-in failed."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        {/* Logo and heading */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600 text-white text-xl font-bold mb-4">
            J
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            Welcome back
          </h1>

          <p className="text-slate-500 mt-2">
            Sign in to continue to JobHub
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">

          {/* Error message */}
          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Google Sign-In */}
          <div className="flex flex-col items-center gap-3 mb-6">

            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => {
                setError("Google authentication was unsuccessful.");
              }}
              theme="outline"
              shape="rectangular"
              size="large"
              text="continue_with"
              width="320"
            />

            {googleLoading && (
              <p className="text-sm text-blue-600">
                Signing in with Google...
              </p>
            )}

          </div>

          {/* Divider */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 border-t border-slate-200"></div>

            <span className="text-xs text-slate-400 font-medium">
              OR CONTINUE WITH EMAIL
            </span>

            <div className="flex-1 border-t border-slate-200"></div>
          </div>

          {/* Email and password login */}
          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full px-4 py-3 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">

                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>

                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  Forgot password?
                </button>

              </div>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full px-4 py-3 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="text-xs text-slate-400 mt-2">
                Password must contain at least 8 characters.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-lg transition duration-200"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

          </form>

          {/* Register navigation */}
          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{" "}

            <button
              type="button"
              onClick={() => navigate("/register")}
              className="text-blue-600 font-semibold hover:text-blue-700"
            >
              Create account
            </button>
          </p>

        </div>
      </div>
    </div>
  );
}

// Google OAuth Provider
function Login() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <p className="text-red-600">
          Google Client ID is missing. Check your frontend .env file.
        </p>
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <LoginContent />
    </GoogleOAuthProvider>
  );
}

export default Login;
