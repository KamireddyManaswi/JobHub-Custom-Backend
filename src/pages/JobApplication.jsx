
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API_URL = "http://localhost:5000";

function JobApplication() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [job, setJob] = useState(null);
  const [user, setUser] = useState(null);

  const [jobLoading, setJobLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [checkingApplication, setCheckingApplication] = useState(true);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [education, setEducation] = useState("");
  const [experience, setExperience] = useState("");
  const [skills, setSkills] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");

  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD LOGGED-IN USER
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        navigate("/login");
        setAuthLoading(false);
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

        if (currentUser.role !== "jobSeeker") {
          setError("Only job seekers can apply for jobs.");
          setUser(currentUser);
          return;
        }

        setUser(currentUser);
        setFullName(currentUser.name || "");
        setEmail(currentUser.email || "");
        setPhone(currentUser.phone || "");
        setEducation(currentUser.education || "");
        setSkills(currentUser.skills || "");

        localStorage.setItem("user", JSON.stringify(currentUser));
      } catch (err) {
        console.error("Error loading user:", err);
        setError("Unable to load your account. Please try again.");
      } finally {
        setAuthLoading(false);
      }
    };

    loadUser();
  }, [navigate, token]);

  // LOAD JOB
  useEffect(() => {
    const loadJob = async () => {
      if (!jobId) {
        setError("Job ID is missing.");
        setJobLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/jobs/${jobId}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load job.");
        }

        const jobData = data.job || data;

        if (!jobData?.id) {
          throw new Error("This job does not exist.");
        }

        setJob(jobData);
      } catch (err) {
        console.error("Error loading job:", err);
        setError(err.message || "Unable to load this job.");
      } finally {
        setJobLoading(false);
      }
    };

    loadJob();
  }, [jobId]);

  // CHECK EXISTING APPLICATION
  useEffect(() => {
    const checkApplication = async () => {
      if (authLoading) return;

      if (!user || !jobId || user.role !== "jobSeeker") {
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
          throw new Error(data.message || "Unable to check applications.");
        }

        const applications = Array.isArray(data)
          ? data
          : data.applications || [];

        const found = applications.some(
          (application) => String(application.jobId) === String(jobId)
        );

        setAlreadyApplied(found);
      } catch (err) {
        console.error("Error checking application:", err);
        setError(err.message || "Unable to check existing applications.");
      } finally {
        setCheckingApplication(false);
      }
    };

    checkApplication();
  }, [authLoading, user, jobId, token]);

  // RESUME FILE SELECTION
  const handleResumeChange = (e) => {
    const file = e.target.files?.[0];

    setError("");
    setResumeFile(null);

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    const allowedExtensions = [".pdf", ".doc", ".docx"];
    const fileName = file.name.toLowerCase();
    const hasValidExtension = allowedExtensions.some((extension) =>
      fileName.endsWith(extension)
    );

    if (!allowedTypes.includes(file.type) || !hasValidExtension) {
      setError("Please upload your resume in PDF, DOC, or DOCX format.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Resume size must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    if (file.size === 0) {
      setError("The selected resume file is empty.");
      e.target.value = "";
      return;
    }

    setResumeFile(file);
  };

  // FORM VALIDATION
  const validateForm = () => {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanEducation = education.trim();
    const cleanExperience = experience.trim();
    const cleanSkills = skills.trim();

    if (!cleanName || cleanName.length < 3) {
      return "Full name must contain at least 3 characters.";
    }

    if (cleanName.length > 60) {
      return "Full name is too long.";
    }

    if (!/^[A-Za-z\s.'-]+$/.test(cleanName)) {
      return "Please enter a valid name.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return "Please enter a valid email address.";
    }

    if (!/^\d{10}$/.test(cleanPhone.replace(/\D/g, ""))) {
      return "Phone number must contain exactly 10 digits.";
    }

    if (cleanEducation.length < 2 || cleanEducation.length > 200) {
      return "Please enter valid education details.";
    }

    if (cleanExperience.length > 1000) {
      return "Experience details are too long.";
    }

    if (cleanSkills.length < 2 || cleanSkills.length > 500) {
      return "Please enter valid skills.";
    }

    if (!resumeFile) {
      return "Please upload your resume.";
    }

    if (coverLetter.trim().length > 2000) {
      return "Cover letter is too long.";
    }

    return null;
  };

  // SUBMIT APPLICATION
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!token || !user) {
      setError("Please log in before applying.");
      return;
    }

    if (user.role !== "jobSeeker") {
      setError("Only job seekers can apply for jobs.");
      return;
    }

    if (!job || job.status !== "active") {
      setError("This job is no longer accepting applications.");
      return;
    }

    if (alreadyApplied) {
      setError("You have already applied for this job.");
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSubmitting(true);

      const applicationData = new FormData();

      applicationData.append("jobId", job.id);
      applicationData.append("fullName", fullName.trim());
      applicationData.append("phone", phone.replace(/\D/g, ""));
      applicationData.append("education", education.trim());
      applicationData.append("experience", experience.trim());
      applicationData.append("skills", skills.trim());
      applicationData.append("coverLetter", coverLetter.trim());
      applicationData.append("resume", resumeFile);

      const response = await fetch(
        `${API_URL}/api/job-applications`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: applicationData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit application."
        );
      }

      setAlreadyApplied(true);
      setSuccess("Application submitted successfully!");

      setTimeout(() => {
        navigate("/my-applications");
      }, 1200);
    } catch (err) {
      console.error("Error submitting application:", err);
      setError(err.message || "Unable to submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || jobLoading || checkingApplication) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto" />
          <p className="text-slate-500 mt-4">Loading application...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-4xl mx-auto px-6 py-10">
          <button
            onClick={() => navigate("/job-seeker")}
            className="text-blue-600 font-medium mb-8"
          >
            ← Back to Jobs
          </button>

          <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
            <h2 className="text-xl font-semibold text-red-700">
              Job not found
            </h2>
            <p className="text-slate-500 mt-2">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (alreadyApplied) {
    return (
      <div className="min-h-screen bg-slate-50">
        <nav className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <button
              onClick={() => navigate("/job-seeker")}
              className="text-2xl font-bold text-blue-600"
            >
              JobHub
            </button>

            <button
              onClick={() => navigate("/my-applications")}
              className="text-blue-600 font-medium"
            >
              My Applications
            </button>
          </div>
        </nav>

        <main className="max-w-3xl mx-auto px-6 py-16">
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
            <div className="text-5xl mb-5">✅</div>
            <h1 className="text-2xl font-bold text-slate-900">
              Already Applied
            </h1>
            <p className="text-slate-500 mt-3">
              You have already submitted an application for this job.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate("/my-applications")}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg"
              >
                View My Applications
              </button>

              <button
                onClick={() => navigate(`/job/${jobId}`)}
                className="border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-6 py-3 rounded-lg"
              >
                Back to Job
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const inputClass =
    "w-full px-4 py-3 border border-slate-300 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate("/job-seeker")}
            className="text-2xl font-bold text-blue-600"
          >
            JobHub
          </button>

          <button
            onClick={() => navigate(`/job/${jobId}`)}
            className="text-slate-600 hover:text-blue-600 font-medium"
          >
            ← Back to Job
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 mb-6 shadow-sm">
          <p className="text-blue-600 font-medium">Applying for</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-2">
            {job.title || "Job"}
          </h1>
          <p className="text-lg text-slate-600 mt-2">
            {job.company || "Company"}
          </p>
          {job.location && (
            <p className="text-slate-500 mt-2">📍 {job.location}</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900">
            Job Application
          </h2>
          <p className="text-slate-500 mt-2 mb-8">
            Fill in your details and upload your resume.
          </p>

          {error && (
            <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  const value = e.target.value;
                  if (/^[A-Za-z\s.'-]*$/.test(value)) {
                    setFullName(value);
                  }
                }}
                placeholder="Enter your full name"
                maxLength={60}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Email *
              </label>
              <input
                type="email"
                value={email}
                readOnly
                className={`${inputClass} bg-slate-50 text-slate-500`}
              />
              <p className="text-xs text-slate-500 mt-2">
                This is the email associated with your JobHub account.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Phone Number *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  if (value.length <= 10) setPhone(value);
                }}
                placeholder="Enter 10 digit phone number"
                inputMode="numeric"
                maxLength={10}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Education *
              </label>
              <input
                type="text"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="Example: B.Tech CSE, 3rd Year"
                maxLength={200}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Experience
              </label>
              <textarea
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="Describe your internships, projects or work experience."
                rows={4}
                maxLength={1000}
                className={`${inputClass} resize-none`}
              />
              <p className="text-xs text-slate-400 mt-1">
                {experience.length}/1000
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Skills *
              </label>
              <textarea
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Example: Java, C++, React, AWS"
                rows={3}
                maxLength={500}
                className={`${inputClass} resize-none`}
                required
              />
              <p className="text-xs text-slate-400 mt-1">
                {skills.length}/500
              </p>
            </div>

            {/* RESUME UPLOAD */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Upload Resume *
              </label>

              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleResumeChange}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg bg-white"
                required
              />

              <p className="text-xs text-slate-500 mt-2">
                Accepted formats: PDF, DOC, DOCX. Maximum size: 5 MB.
              </p>

              {resumeFile && (
                <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <p className="text-sm font-medium text-blue-800">
                    Selected resume: {resumeFile.name}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    {(resumeFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Cover Letter
              </label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Why are you a good fit for this job?"
                rows={6}
                maxLength={2000}
                className={`${inputClass} resize-none`}
              />
              <p className="text-xs text-slate-400 mt-1">
                {coverLetter.length}/2000
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3.5 rounded-lg transition"
            >
              {submitting ? "Uploading and Submitting..." : "Submit Application"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default JobApplication;
