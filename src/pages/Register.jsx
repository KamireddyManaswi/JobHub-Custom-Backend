import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("jobSeeker");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const passwordRules = {
    length: password.length >= 8,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
  };

  const strongPassword = Object.values(passwordRules).every(Boolean);

  const getPasswordStrength = () => {
    if (!password) return { text: "", width: "w-0" };

    const score = Object.values(passwordRules).filter(Boolean).length;

    if (score <= 2) return { text: "Weak", width: "w-1/3" };
    if (score <= 4) return { text: "Medium", width: "w-2/3" };
    return { text: "Strong", width: "w-full" };
  };

  const strength = getPasswordStrength();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setError("Please enter a name containing at least 2 characters.");
      return;
    }

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!strongPassword) {
      setError(
        "Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character."
      );
      return;
    }

    if (!confirmPassword) {
      setError("Please re-enter your password.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create your account.");
      }

      setSuccess("Account created successfully! Please sign in with your new account.");
      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setRole("jobSeeker");
    } catch (err) {
      console.error("Registration failed:", err);
      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to the server. Make sure your backend is running on port 5000."
          : err.message || "Unable to create your account."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600 text-white text-xl font-bold mb-4">
            J
          </div>
          <h1 className="text-3xl font-bold text-slate-900">
            Create your account
          </h1>
          <p className="text-slate-500 mt-2">
            Join JobHub and find your next opportunity
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={handleRegister} className="space-y-5">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-700">
                {success}
              </div>
            )}

            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Full name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-4 py-3 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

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
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                autoComplete="new-password"
                className="w-full px-4 py-3 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              {password && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">Password strength</span>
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

              <div className="mt-3 text-xs space-y-1">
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
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Re-enter password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                className={`w-full px-4 py-3 rounded-lg border ${
                  confirmPassword && password !== confirmPassword
                    ? "border-red-400 focus:border-red-500"
                    : confirmPassword && password === confirmPassword
                    ? "border-green-400 focus:border-green-500"
                    : "border-slate-300 focus:border-blue-500"
                } text-slate-900 placeholder-slate-400 outline-none transition focus:ring-2 focus:ring-blue-100`}
              />
              {confirmPassword && (
                <p
                  className={`text-xs mt-2 ${
                    password === confirmPassword
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {password === confirmPassword
                    ? "✓ Passwords match"
                    : "✗ Passwords do not match"}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">
                I want to
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("jobSeeker")}
                  className={`p-4 rounded-xl border text-left transition ${
                    role === "jobSeeker"
                      ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="text-lg mb-1">🔍</div>
                  <div className="font-semibold text-slate-800">Find a job</div>
                  <div className="text-xs text-slate-500 mt-1">
                    I'm looking for opportunities
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("employer")}
                  className={`p-4 rounded-xl border text-left transition ${
                    role === "employer"
                      ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="text-lg mb-1">💼</div>
                  <div className="font-semibold text-slate-800">Hire talent</div>
                  <div className="text-xs text-slate-500 mt-1">
                    I'm looking for candidates
                  </div>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-lg transition duration-200 shadow-sm hover:shadow"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="text-blue-600 font-semibold hover:text-blue-700"
            >
              Sign in
            </button>
          </p>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6 px-4">
          By creating an account, you agree to our Terms of Service and
          Privacy Policy.
        </p>
      </div>
    </div>
  );
}

export default Register;
