
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function JobList() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/jobs`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load jobs.");
        }

        const jobsData = Array.isArray(data)
          ? data
          : data.jobs || data.data || [];

        setJobs(jobsData);
      } catch (err) {
        console.error("Error fetching jobs:", err);
        setError(err.message || "Unable to load jobs.");
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <h1 className="text-xl font-bold text-slate-900">
            JobHub
          </h1>

          <p className="text-sm text-slate-500">
            Find your next opportunity
          </p>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-6 py-10">

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            Find Jobs
          </h2>

          <p className="text-slate-500 mt-2">
            Explore opportunities posted by employers.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 mb-6 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-10 text-slate-500">
            Loading jobs...
          </div>
        )}

        {/* No jobs */}
        {!loading && !error && jobs.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <div className="text-4xl mb-3">
              🔍
            </div>

            <h3 className="text-lg font-semibold text-slate-800">
              No jobs available
            </h3>

            <p className="text-sm text-slate-500 mt-2">
              Check back later for new opportunities.
            </p>
          </div>
        )}

        {/* Jobs */}
        {!loading && jobs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {jobs.map((job) => (
              <div
                key={job.id}
                className="bg-white border border-slate-200 rounded-xl p-6 hover:border-blue-300 hover:shadow-sm transition"
              >

                {/* Job title */}
                <h3 className="text-xl font-semibold text-slate-900">
                  {job.title}
                </h3>

                {/* Company */}
                <p className="text-slate-600 mt-1">
                  {job.company}
                </p>

                {/* Job information */}
                <div className="flex flex-wrap gap-3 mt-4">
                  {job.location && (
                    <span className="text-sm text-slate-600">
                      📍 {job.location}
                    </span>
                  )}

                  {job.type && (
                    <span className="text-sm text-slate-600">
                      💼 {job.type}
                    </span>
                  )}

                  {job.salary && (
                    <span className="text-sm text-slate-600">
                      💰 {job.salary}
                    </span>
                  )}
                </div>

                {/* Skills */}
                {job.skills && (
                  <p className="text-sm text-slate-500 mt-4">
                    <span className="font-medium text-slate-700">
                      Skills:
                    </span>{" "}
                    {job.skills}
                  </p>
                )}

                {/* View button */}
                <button
                  onClick={() => navigate(`/job/${job.id}`)}
                  className="mt-5 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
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

export default JobList;
