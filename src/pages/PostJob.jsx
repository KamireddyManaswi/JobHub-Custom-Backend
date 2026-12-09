
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function PostJob() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");

  const [state, setState] = useState("");
  const [city, setCity] = useState("");

  const [type, setType] = useState("Full Time");

  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");

  const [skills, setSkills] = useState("");
  const [description, setDescription] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Indian locations
  const locations = {
    "Andhra Pradesh": [
      "Visakhapatnam", "Vijayawada", "Guntur",
      "Tirupati", "Nellore", "Kurnool",
    ],
    "Arunachal Pradesh": ["Itanagar", "Naharlagun", "Tawang"],
    Assam: ["Guwahati", "Dibrugarh", "Silchar", "Jorhat", "Tezpur"],
    Bihar: ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur"],
    Chhattisgarh: ["Raipur", "Bhilai", "Bilaspur", "Korba"],
    Goa: ["Panaji", "Vasco da Gama", "Margao"],
    Gujarat: ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar"],
    Haryana: ["Gurugram", "Faridabad", "Panipat", "Ambala", "Hisar"],
    "Himachal Pradesh": ["Shimla", "Dharamshala", "Manali", "Solan"],
    Jharkhand: ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro"],
    Karnataka: ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi", "Belagavi"],
    Kerala: ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur", "Kollam"],
    "Madhya Pradesh": ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain"],
    Maharashtra: ["Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad", "Thane"],
    Manipur: ["Imphal"],
    Meghalaya: ["Shillong", "Tura"],
    Mizoram: ["Aizawl"],
    Nagaland: ["Kohima", "Dimapur"],
    Odisha: ["Bhubaneswar", "Cuttack", "Rourkela", "Puri"],
    Punjab: ["Chandigarh", "Amritsar", "Ludhiana", "Jalandhar", "Patiala"],
    Rajasthan: ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer"],
    Sikkim: ["Gangtok"],
    "Tamil Nadu": [
      "Chennai", "Coimbatore", "Madurai", "Tiruchirappalli",
      "Salem", "Tirunelveli", "Vellore", "Erode", "Thanjavur",
    ],
    Telangana: ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar"],
    Tripura: ["Agartala"],
    "Uttar Pradesh": [
      "Lucknow", "Kanpur", "Noida", "Ghaziabad", "Agra",
      "Varanasi", "Prayagraj", "Meerut",
    ],
    Uttarakhand: ["Dehradun", "Haridwar", "Nainital", "Rishikesh"],
    "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Siliguri", "Asansol"],
    "Jammu and Kashmir": ["Srinagar", "Jammu"],
    Delhi: ["New Delhi", "Delhi"],
    Puducherry: ["Puducherry"],
  };

  const handleStateChange = (e) => {
    setState(e.target.value);
    setCity("");
  };

  const handleSalaryMinChange = (e) => {
    if (/^\d*$/.test(e.target.value)) {
      setSalaryMin(e.target.value);
    }
  };

  const handleSalaryMaxChange = (e) => {
    if (/^\d*$/.test(e.target.value)) {
      setSalaryMax(e.target.value);
    }
  };

  const validateForm = () => {
    if (!title.trim()) return "Please enter the job title.";
    if (title.trim().length < 2) {
      return "Job title must contain at least 2 characters.";
    }

    if (!company.trim()) return "Please enter the company name.";
    if (!state) return "Please select a state.";
    if (!city) return "Please select a city.";
    if (!salaryMin) return "Please enter the minimum salary.";
    if (!salaryMax) return "Please enter the maximum salary.";

    const min = Number(salaryMin);
    const max = Number(salaryMax);

    if (min <= 0) return "Minimum salary must be greater than ₹0.";
    if (max <= 0) return "Maximum salary must be greater than ₹0.";
    if (min > max) {
      return "Minimum salary cannot be greater than maximum salary.";
    }

    if (!skills.trim()) return "Please enter the required skills.";
    if (!description.trim()) return "Please enter the job description.";
    if (description.trim().length < 20) {
      return "Job description should contain at least 20 characters.";
    }

    return "";
  };

  // POST JOB USING EXPRESS + JWT
  const handlePostJob = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);

      const min = Number(salaryMin);
      const max = Number(salaryMax);

      const jobData = {
        title: title.trim(),
        company: company.trim(),
        location: `${city}, ${state}, India`,
        city,
        state,
        country: "India",
        type,
        salaryMin: min,
        salaryMax: max,
        salary: `₹${min.toLocaleString("en-IN")} - ₹${max.toLocaleString("en-IN")}`,
        skills: skills.trim(),
        description: description.trim(),
      };

      const response = await fetch(`${API_URL}/api/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(jobData),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
          return;
        }

        throw new Error(data.message || "Failed to post the job.");
      }

      console.log("Job posted successfully:", data);

      setSuccess("Job posted successfully!");

      // Clear form
      setTitle("");
      setCompany("");
      setState("");
      setCity("");
      setType("Full Time");
      setSalaryMin("");
      setSalaryMax("");
      setSkills("");
      setDescription("");
    } catch (err) {
      console.error("Error posting job:", err);
      setError(err.message || "Failed to post the job.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="max-w-3xl mx-auto">

        {/* HEADER */}
        <div className="mb-8">
          <button
            type="button"
            onClick={() => navigate("/employer")}
            className="text-sm text-blue-600 hover:text-blue-700 mb-4"
          >
            ← Back to Dashboard
          </button>

          <h1 className="text-3xl font-bold text-slate-900">
            Post a Job
          </h1>

          <p className="text-slate-500 mt-2">
            Find the right candidate for your organization.
          </p>
        </div>

        {/* FORM CARD */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={handlePostJob} className="space-y-6">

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

            {/* JOB TITLE */}
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Job Title
              </label>

              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Software Engineer"
                maxLength={100}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* COMPANY */}
            <div>
              <label
                htmlFor="company"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Company
              </label>

              <input
                id="company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Google"
                maxLength={100}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* LOCATION */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Job Location
              </label>

              <div className="grid md:grid-cols-2 gap-4">
                <select
                  value={state}
                  onChange={handleStateChange}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Select State</option>

                  {Object.keys(locations).map((stateName) => (
                    <option key={stateName} value={stateName}>
                      {stateName}
                    </option>
                  ))}
                </select>

                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  disabled={!state}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="">
                    {state ? "Select City" : "Select State First"}
                  </option>

                  {state &&
                    locations[state]?.map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                </select>
              </div>

              {state && city && (
                <div className="mt-3 px-4 py-3 rounded-lg bg-blue-50 border border-blue-100 text-sm text-blue-700">
                  📍 {city}, {state}, India
                </div>
              )}

              <p className="text-xs text-slate-400 mt-2">
                Select a valid state and city. You cannot enter an arbitrary location.
              </p>
            </div>

            {/* JOB TYPE */}
            <div>
              <label
                htmlFor="type"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Job Type
              </label>

              <select
                id="type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="Full Time">Full Time</option>
                <option value="Part Time">Part Time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            {/* SALARY */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Salary Range
              </label>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="salaryMin"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Minimum Salary (₹ / year)
                  </label>

                  <input
                    id="salaryMin"
                    type="text"
                    inputMode="numeric"
                    value={salaryMin}
                    onChange={handleSalaryMinChange}
                    placeholder="e.g. 400000"
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="salaryMax"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Maximum Salary (₹ / year)
                  </label>

                  <input
                    id="salaryMax"
                    type="text"
                    inputMode="numeric"
                    value={salaryMax}
                    onChange={handleSalaryMaxChange}
                    placeholder="e.g. 800000"
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-400 mt-2">
                Enter numbers only. Example: ₹4,00,000 - ₹8,00,000 per year.
              </p>
            </div>

            {/* SKILLS */}
            <div>
              <label
                htmlFor="skills"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Required Skills
              </label>

              <input
                id="skills"
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g. Java, React, SQL"
                className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="text-xs text-slate-400 mt-2">
                Separate skills using commas.
              </p>
            </div>

            {/* DESCRIPTION */}
            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Job Description
              </label>

              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the role, responsibilities and requirements..."
                rows="6"
                maxLength={3000}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none"
              />

              <p className="text-xs text-slate-400 mt-2">
                Minimum 20 characters.
              </p>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-lg transition"
            >
              {loading ? "Posting Job..." : "Post Job"}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}

export default PostJob;
