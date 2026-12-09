
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API_URL = "http://localhost:5000";

function JobDetails() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [job, setJob] = useState(null);

  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingJob, setLoadingJob] = useState(true);

  const [hasApplied, setHasApplied] = useState(false);
  const [checkingApplication, setCheckingApplication] = useState(true);

  const [error, setError] = useState("");

  // ==========================================
  // 1. LOAD LOGGED-IN USER
  // ==========================================

  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        navigate("/login");
        setLoadingUser(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
          return;
        }

        const currentUser = data.user || data;

        setUser(currentUser);
        setUserRole(currentUser.role);

        localStorage.setItem("user", JSON.stringify(currentUser));

      } catch (err) {
        console.error("Error loading user:", err);
        setError("Unable to load your account. Please try again.");
      } finally {
        setLoadingUser(false);
      }
    };

    loadUser();
  }, [navigate, token]);

  // ==========================================
  // 2. LOAD JOB FROM POSTGRESQL
  // ==========================================

  useEffect(() => {
    const loadJob = async () => {
      if (!jobId) {
        setError("Job ID is missing.");
        setLoadingJob(false);
        return;
      }

      try {
        console.log("Loading job:", jobId);

        const response = await fetch(
          `${API_URL}/api/jobs/${jobId}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load job.");
        }

        const jobData = data.job || data;

        if (!jobData || !jobData.id) {
          throw new Error("This job does not exist.");
        }

        console.log("Job loaded:", jobData);

        setJob(jobData);

      } catch (err) {
        console.error("Error loading job:", err);
        setError(err.message || "Unable to load this job.");
      } finally {
        setLoadingJob(false);
      }
    };

    loadJob();
  }, [jobId]);

  // ==========================================
  // 3. CHECK WHETHER USER ALREADY APPLIED
  // ==========================================

  useEffect(() => {
    const checkApplication = async () => {
      if (!user || !jobId || userRole !== "jobSeeker") {
        setCheckingApplication(false);
        return;
      }

      try {
        setCheckingApplication(true);

        const response = await fetch(
          `${API_URL}/api/job-applications/mine`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to check applications."
          );
        }

        // Support different API response formats
        const applications = Array.isArray(data)
          ? data
          : data.applications || data.data || [];

        const alreadyApplied = applications.some(
          (application) =>
            String(application.jobId) === String(jobId)
        );

        setHasApplied(alreadyApplied);

      } catch (err) {
        console.error("Error checking application:", err);
        setHasApplied(false);
      } finally {
        setCheckingApplication(false);
      }
    };

    checkApplication();
  }, [user, jobId, userRole, token]);

  // ==========================================
  // 4. APPLY FOR JOB
  // ==========================================

  const handleApply = () => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (userRole !== "jobSeeker") {
      setError("Only job seekers can apply for jobs.");
      return;
    }

    if (!job) {
      setError("Job information is unavailable.");
      return;
    }

    if (String(job.employerId) === String(user.id)) {
      setError("You cannot apply to your own job.");
      return;
    }

    if (hasApplied) {
      setError("You have already applied for this job.");
      return;
    }

    if (job.status === "closed" || job.isClosed === true) {
      setError("This job is no longer accepting applications.");
      return;
    }

    navigate(`/job-application/${jobId}`);
  };

  // ==========================================
  // 5. BACK NAVIGATION
  // ==========================================

  const handleBack = () => {
    if (userRole === "employer") {
      navigate("/employer");
    } else {
      navigate("/job-seeker");
    }
  };

  // ==========================================
  // 6. LOADING
  // ==========================================

  if (loadingUser || loadingJob) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto" />

          <p className="text-slate-500 mt-4">
            Loading job...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // 7. JOB NOT FOUND
  // ==========================================

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Job not found
          </h1>

          <p className="text-slate-500 mt-2">
            {error || "This job may have been removed."}
          </p>

          <button
            onClick={handleBack}
            className="mt-6 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // 8. MAIN PAGE
  // ==========================================

  const skills = Array.isArray(job.skills)
    ? job.skills
    : typeof job.skills === "string"
      ? job.skills.split(",")
      : [];

  return (
    <div className="min-h-screen bg-slate-50">

      {/* NAVBAR */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={handleBack}
            className="text-2xl font-bold text-blue-600"
          >
            JobHub
          </button>

          <button
            onClick={handleBack}
            className="text-sm font-medium text-slate-600 hover:text-blue-600"
          >
            ← Back to Dashboard
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-10">

        {/* ERROR */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            {error}
          </div>
        )}

        {/* JOB HEADER */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">

          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">

            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                {job.title || "Untitled Job"}
              </h1>

              <p className="text-lg text-blue-600 font-medium mt-2">
                {job.company || "Company"}
              </p>

              {job.location && (
                <p className="text-slate-500 mt-3">
                  📍 {job.location}
                </p>
              )}
            </div>

            {/* APPLY SECTION */}
            <div>

              {userRole === "jobSeeker" && (
                <>
                  {checkingApplication ? (
                    <button
                      disabled
                      className="px-7 py-3 bg-slate-200 text-slate-500 font-semibold rounded-lg"
                    >
                      Checking...
                    </button>
                  ) : hasApplied ? (
                    <div className="flex flex-col items-center gap-2">
                      <button
                        disabled
                        className="px-7 py-3 bg-green-100 text-green-700 font-semibold rounded-lg cursor-not-allowed"
                      >
                        ✓ Applied
                      </button>

                      <span className="text-sm text-slate-500">
                        Application submitted
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={handleApply}
                      disabled={job.status === "closed" || job.isClosed === true}
                      className="px-7 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition"
                    >
                      {job.status === "closed" || job.isClosed === true
                        ? "Applications Closed"
                        : "Apply Now"}
                    </button>
                  )}
                </>
              )}

              {userRole === "employer" && (
                <div className="px-5 py-3 bg-slate-100 text-slate-600 rounded-lg font-medium text-center">
                  Employer View
                </div>
              )}

            </div>
          </div>

          {/* JOB TAGS */}
          <div className="flex flex-wrap gap-3 mt-6">

            {job.type && (
              <span className="px-4 py-2 bg-blue-50 text-blue-600 rounded-full text-sm">
                💼 {job.type}
              </span>
            )}

            {job.salary && (
              <span className="px-4 py-2 bg-green-50 text-green-600 rounded-full text-sm">
                💰 {job.salary}
              </span>
            )}

            {job.location && (
              <span className="px-4 py-2 bg-slate-100 text-slate-600 rounded-full text-sm">
                📍 {job.location}
              </span>
            )}

            {job.status && (
              <span className={`px-4 py-2 rounded-full text-sm ${
                job.status === "active"
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}>
                {job.status === "active" ? "Active" : "Closed"}
              </span>
            )}

          </div>
        </div>

        {/* JOB DESCRIPTION */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 mt-6">
          <h2 className="text-xl font-bold text-slate-900">
            Job Description
          </h2>

          <p className="text-slate-600 mt-4 leading-7 whitespace-pre-line">
            {job.description || "No description provided."}
          </p>
        </div>

        {/* REQUIRED SKILLS */}
        {skills.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 mt-6">
            <h2 className="text-xl font-bold text-slate-900">
              Required Skills
            </h2>

            <div className="flex flex-wrap gap-2 mt-4">
              {skills.map((skill, index) => (
                <span
                  key={index}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm"
                >
                  {String(skill).trim()}
                </span>
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default JobDetails;
