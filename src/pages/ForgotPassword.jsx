
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../config";
function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: cleanEmail }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send verification code."
        );
      }

      navigate("/verify-otp", {
        state: { email: cleanEmail },
      });

    } catch (err) {
      setError(err.message || "Something went wrong.");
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

          <h1 className="text-2xl font-bold text-slate-900">
            JobHub
          </h1>

          <p className="text-slate-500 mt-1">
            Get back to your career journey
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">

          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Forgot Password?
          </h2>

          <p className="text-sm text-slate-500 mb-6">
            Enter the registered email address of the account
            whose password you want to reset. We will send
            a six-digit verification code to that email.
          </p>

          <form onSubmit={handleSubmit}>

            <label className="block text-sm font-medium text-slate-700 mb-2">
              Registered Email Address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
              autoComplete="email"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />

            {error && (
              <p className="text-sm text-red-600 mt-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Sending code..." : "Send Verification Code"}
            </button>

          </form>

          <button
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

export default ForgotPassword;
