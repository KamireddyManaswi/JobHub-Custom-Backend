
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function SavedJobs() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // CHECK LOGIN AND LOAD SAVED JOBS
  // ==========================================

  useEffect(() => {
    const loadSavedJobs = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        // Get logged-in user
        const userResponse = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const userData = await userResponse.json();

        if (!userResponse.ok) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
          return;
        }

        const currentUser = userData.user || userData;

        if (currentUser.role !== "jobSeeker") {
          setError("Only job seekers can view saved jobs.");
          return;
        }

        setUser(currentUser);

        // Read saved job IDs from localStorage
        const savedKey = `savedJobs_${currentUser.id}`;

        const savedJobIds = JSON.parse(
          localStorage.getItem(savedKey) || "[]"
        );

        console.log("Saved Job IDs:", savedJobIds);

        if (!Array.isArray(savedJobIds) || savedJobIds.length === 0) {
          setSavedJobs([]);
          return;
        }

        // Fetch job details from Express
        const jobPromises = savedJobIds.map(async (jobId) => {
          try {
            const response = await fetch(
              `${API_URL}/api/jobs/${encodeURIComponent(jobId)}`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            if (!response.ok) {
              // Ignore jobs that no longer exist
              if (response.status === 404) {
                return null;
              }

              throw new Error(`Unable to load job ${jobId}`);
            }

            const data = await response.json();

            return data.job || data;
          } catch (jobError) {
            console.error(
              `Error loading job ${jobId}:`,
              jobError
            );

            return null;
          }
        });

        const jobs = await Promise.all(jobPromises);

        // Remove jobs that no longer exist
        const validJobs = jobs.filter(
          (job) => job && job.id
        );

        setSavedJobs(validJobs);

        // Keep localStorage clean if some jobs were deleted
        const validIds = validJobs.map((job) => job.id);

        localStorage.setItem(
          savedKey,
          JSON.stringify(validIds)
        );

      } catch (err) {
        console.error("Error loading saved jobs:", err);

        setError(
          "Unable to load saved jobs. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    loadSavedJobs();
  }, [navigate]);

  // ==========================================
  // REMOVE SAVED JOB
  // ==========================================

  const handleRemoveSavedJob = (jobId) => {
    if (!user) return;

    try {
      setError("");

      const savedKey = `savedJobs_${user.id}`;

      const currentSavedJobs = JSON.parse(
        localStorage.getItem(savedKey) || "[]"
      );

      const updatedSavedJobs = currentSavedJobs.filter(
        (id) => id !== jobId
      );

      localStorage.setItem(
        savedKey,
        JSON.stringify(updatedSavedJobs)
      );

      // Update UI immediately
      setSavedJobs((previousJobs) =>
        previousJobs.filter((job) => job.id !== jobId)
      );
    } catch (err) {
      console.error("Error removing saved job:", err);

      setError("Unable to remove saved job. Please try again.");
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto"></div>

          <p className="text-slate-500 mt-4">
            Loading saved jobs...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">

      {/* NAVBAR */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-4">

          <div className="flex items-center justify-between">

            {/* LOGO */}
            <button
              onClick={() => navigate("/job-seeker")}
              className="text-2xl font-bold text-blue-600"
            >
              JobHub
            </button>

            {/* RIGHT */}
            <div className="flex items-center gap-4">

              <button
                onClick={() => navigate("/job-seeker")}
                className="px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-100 transition"
              >
                Dashboard
              </button>

              <button
                onClick={() => navigate("/my-applications")}
                className="px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-100 transition"
              >
                My Applications
              </button>

              <button
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-100 transition"
              >
                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold">
                  {user?.email?.charAt(0).toUpperCase()}
                </div>

                <span className="hidden sm:block font-medium text-slate-700">
                  Profile
                </span>
              </button>

            </div>
          </div>
        </div>
      </nav>

      {/* MAIN */}
      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* HEADER */}
        <div className="flex items-center justify-between mb-8">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Saved Jobs
            </h1>

            <p className="text-slate-500 mt-2">
              Jobs you saved for later.
            </p>
          </div>

          <div className="bg-blue-100 text-blue-700 px-4 py-2 rounded-full font-semibold">
            {savedJobs.length} Saved
          </div>

        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            {error}
          </div>
        )}

        {/* EMPTY */}
        {savedJobs.length === 0 ? (

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">

            <div className="text-5xl mb-4">
              ☆
            </div>

            <h2 className="text-2xl font-bold text-slate-800">
              No saved jobs yet
            </h2>

            <p className="text-slate-500 mt-2">
              Save jobs you're interested in and find them here later.
            </p>

            <button
              onClick={() => navigate("/job-seeker")}
              className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition"
            >
              Browse Jobs
            </button>

          </div>

        ) : (

          /* JOB CARDS */
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

            {savedJobs.map((job) => (

              <div
                key={job.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition"
              >

                {/* TOP */}
                <div className="flex items-start justify-between gap-4">

                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {job.title || "Untitled Job"}
                    </h2>

                    <p className="text-blue-600 font-medium mt-2">
                      {job.company || "Company"}
                    </p>
                  </div>

                  {/* REMOVE */}
                  <button
                    onClick={() => handleRemoveSavedJob(job.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                  >
                    Remove
                  </button>

                </div>

                {/* LOCATION */}
                {job.location && (
                  <p className="text-sm text-slate-500 mt-3">
                    📍 {job.location}
                  </p>
                )}

                {/* JOB TYPE */}
                {job.type && (
                  <span className="inline-block mt-3 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm">
                    {job.type}
                  </span>
                )}

                {/* DESCRIPTION */}
                {job.description && (
                  <p className="text-sm text-slate-500 mt-4 line-clamp-3">
                    {job.description}
                  </p>
                )}

                {/* VIEW JOB */}
                <button
                  onClick={() => navigate(`/job/${job.id}`)}
                  className="w-full mt-5 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition"
                >
                  View Job
                </button>

              </div>

            ))}

          </div>

        )}

      </main>
    </div>
  );
}

export default SavedJobs;
