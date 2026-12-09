
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import API_URL from "../config";
function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  // Received from VerifyOTP.jsx after successful OTP verification.
  const resetToken = location.state?.resetToken;

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Password requirements
  const passwordRules = {
    length: password.length >= 8,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
  };

  const strongPassword = Object.values(passwordRules).every(Boolean);

  // Password strength indicator
  const getPasswordStrength = () => {
    if (!password) return { text: "", width: "w-0" };

    const score = Object.values(passwordRules).filter(Boolean).length;

    if (score <= 2) return { text: "Weak", width: "w-1/3" };
    if (score <= 4) return { text: "Medium", width: "w-2/3" };

    return { text: "Strong", width: "w-full" };
  };

  const strength = getPasswordStrength();

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!resetToken) {
      setError("Password reset session is missing. Please verify your OTP again.");
      return;
    }

    if (!strongPassword) {
      setError(
        "Please satisfy all five password requirements before continuing."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            resetToken,
            newPassword: password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to reset password.");
      }

      setSuccess("Password changed successfully! Redirecting to login...");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2000);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-blue-600 text-white text-2xl font-bold mb-3">
            J
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            JobHub
          </h1>

          <p className="text-slate-500 mt-1">
            Secure password recovery
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">

          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Create New Password
          </h2>

          <p className="text-sm text-slate-500 mb-6">
            Your email has been verified. Enter your new password below.
          </p>

          <form onSubmit={handleSubmit}>

            {/* New Password */}
            <label className="block text-sm font-medium text-slate-700 mb-2">
              New Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              autoComplete="new-password"
              required
              className="w-full px-4 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />

            {/* Password Strength */}
            {password && (
              <div className="mt-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">
                    Password strength
                  </span>

                  <span className="font-medium text-slate-700">
                    {strength.text}
                  </span>
                </div>

                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${strength.width} ${
                      strength.text === "Weak"
                        ? "bg-red-500"
                        : strength.text === "Medium"
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Password Requirements */}
            <div className="mt-3 mb-5 text-xs space-y-1">
              <p className={passwordRules.length ? "text-green-600" : "text-slate-400"}>
                {passwordRules.length ? "✓" : "○"} At least 8 characters
              </p>

              <p className={passwordRules.uppercase ? "text-green-600" : "text-slate-400"}>
                {passwordRules.uppercase ? "✓" : "○"} One uppercase letter
              </p>

              <p className={passwordRules.lowercase ? "text-green-600" : "text-slate-400"}>
                {passwordRules.lowercase ? "✓" : "○"} One lowercase letter
              </p>

              <p className={passwordRules.number ? "text-green-600" : "text-slate-400"}>
                {passwordRules.number ? "✓" : "○"} One number
              </p>

              <p className={passwordRules.special ? "text-green-600" : "text-slate-400"}>
                {passwordRules.special ? "✓" : "○"} One special character
              </p>
            </div>

            {/* Confirm Password */}
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Confirm New Password
            </label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              autoComplete="new-password"
              required
              className={`w-full px-4 py-3 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 ${
                confirmPassword && password !== confirmPassword
                  ? "border-red-400"
                  : confirmPassword && password === confirmPassword
                  ? "border-green-400"
                  : "border-slate-300"
              }`}
            />

            {confirmPassword && (
              <p className={`text-xs mt-2 ${
                password === confirmPassword
                  ? "text-green-600"
                  : "text-red-600"
              }`}>
                {password === confirmPassword
                  ? "✓ Passwords match"
                  : "✗ Passwords do not match"}
              </p>
            )}

            {/* Error */}
            {error && (
              <p className="text-sm text-red-600 mt-4">
                {error}
              </p>
            )}

            {/* Success */}
            {success && (
              <p className="text-sm text-green-600 mt-4">
                {success}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !resetToken || !strongPassword || password !== confirmPassword}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </button>

          </form>

          <button
            type="button"
            onClick={() => navigate("/login")}
            className="w-full mt-5 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Login
          </button>

        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
