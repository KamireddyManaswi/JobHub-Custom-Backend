
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import API_URL from "../config";
function VerifyOTP() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("Email is missing. Please request a new verification code.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid six-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/verify-reset-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, otp }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      navigate("/reset-password", {
        state: {
          resetToken: data.resetToken,
        },
        replace: true,
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-blue-600 text-white text-2xl font-bold mb-3">
            J
          </div>
          <h1 className="text-2xl font-bold text-slate-900">JobHub</h1>
          <p className="text-slate-500 mt-1">
            Secure password recovery
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">

          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Verify Your Email
          </h2>

          <p className="text-sm text-slate-500 mb-6">
            Enter the six-digit verification code sent to:
            <br />
            <strong className="text-slate-700">{email || "Your email"}</strong>
          </p>

          <form onSubmit={handleVerify}>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Verification Code
            </label>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Enter 6-digit OTP"
              required
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-center text-xl tracking-[0.5em] outline-none focus:ring-2 focus:ring-blue-500"
            />

            {error && (
              <p className="text-sm text-red-600 mt-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </form>

          <button
            onClick={() => navigate("/forgot-password")}
            className="w-full mt-5 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Request a new code
          </button>

        </div>
      </div>
    </div>
  );
}

export default VerifyOTP;
