import { useState, useEffect } from "react";
import { auth, db } from "./firebase";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  addDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";

function LegalQueries({
  selectedCategory = "",
  selectedTopic = "",
  goTo,
}) {
  const [category, setCategory] = useState(selectedCategory);
  const [topic, setTopic] = useState(selectedTopic);
  const [description, setDescription] = useState("");
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState(null);

  const categories = {
    "Transport & Traffic Rules": [
      "Traffic Fine Verification",
      "Driving Licence Rules",
      "Helmet & Seat Belt Rules",
      "Railway Passenger Rights",
      "Parking Disputes",
    ],
    "Banking & Financial Rights": [
      "UPI Payment Failed",
      "Wrong UPI Transfer",
      "ATM Cash Not Received",
      "Unauthorized Transactions",
      "Tax Notices & Refunds",
    ],
    "Consumer Rights & Services": [
      "Online Shopping Refund",
      "Defective Products",
      "Restaurant Bill Checker",
      "Duplicate Charges",
      "Consumer Complaints",
    ],
    "Employment, Education & Property": [
      "Unpaid Salary",
      "Workplace Disputes",
      "Termination Issues",
      "College Fee Refunds",
      "Rental Deposit Disputes",
    ],
    "Cybercrime & Digital Safety": [
      "Online Payment Scams",
      "Phishing Websites",
      "Social Media Impersonation",
      "Identity Misuse",
      "Cybercrime Reporting",
    ],
    "Government Services & Citizen Rights": [
      "Certificate Delays",
      "Application Rejection",
      "Government Complaints",
      "Public Grievances",
      "Department Information",
    ],
  };

  // Update selected category and topic
  useEffect(() => {
    setCategory(selectedCategory);
    setTopic(selectedTopic);
  }, [selectedCategory, selectedTopic]);

  // Load previous queries from Firebase
  const loadQueries = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) return;

    try {
      const q = query(
        collection(db, "legalQueries"),
        where("userId", "==", currentUser.uid),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(q);

      setQueries(
        snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );
    } catch (error) {
      console.error("Loading queries failed:", error);
      setMessage("Could not load your previous queries.");
    }
  };

  useEffect(() => {
    loadQueries();
  }, []);

  // Submit question and generate AI guidance
  const handleSubmit = async (event) => {
    event.preventDefault();

    const currentUser = auth.currentUser;

    if (!currentUser) {
      setMessage("Please log in first.");
      return;
    }

    if (!category || !topic || !description.trim()) {
      setMessage("Please complete all required fields.");
      return;
    }

    setLoading(true);
    setMessage("");

try {
  const requestStarted = Date.now();

  console.log("LawBuddy: Sending request to Gemini...");

  const response = await fetch(
    "https://lawbuddy-aqwj.onrender.com/api/legal-guidance",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        category,
        topic,
        question: description.trim(),
      }),
    }
  );

  console.log(
    "LawBuddy: Backend response received in",
    ((Date.now() - requestStarted) / 1000).toFixed(2),
    "seconds"
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || data.error ||
      "Unable to generate legal guidance. Please try again."
    );
  }

  if (!data.answer) {
    throw new Error("No answer received from Gemini.");
  }

  console.log(
    "LawBuddy: Answer received successfully."
  );

  // Continue with your existing Firestore saving code below.

      const savedQuery = await addDoc(
        collection(db, "legalQueries"),
        {
          userId: currentUser.uid,
          email: currentUser.email,
          category,
          topic,
          description: description.trim(),
          answer: data.answer,
          status: "Answered",

          verificationStatus:
            data.verificationStatus ||
            "NOT_INDEPENDENTLY_VERIFIED",

          lastVerified: data.lastVerified || null,

          generatedAt:
            data.generatedAt || new Date().toISOString(),

          createdAt: serverTimestamp(),
        }
      );

      // Automatically expand the new answer
      setExpanded(savedQuery.id);

      setMessage(
        "Your legal guidance was generated successfully!"
      );

      setDescription("");

      await loadQueries();

    } catch (error) {
      console.error("Legal guidance error:", error);

      setMessage(
        error.message || "Unable to generate legal guidance."
      );

    } finally {
      setLoading(false);
    }
  };

  // Copy AI answer
  const copyAnswer = async (answer) => {
    try {
      await navigator.clipboard.writeText(answer);

      setMessage("Guidance copied successfully!");

    } catch {
      setMessage("Unable to copy the guidance.");
    }
  };

  // Download legal guidance report
  const downloadAnswer = (item) => {
    const content = [
      "LAWBUDDY - LEGAL GUIDANCE REPORT",
      "",
      `Category: ${item.category}`,
      `Topic: ${item.topic}`,
      `Question: ${item.description}`,
      "",
      "AI LEGAL GUIDANCE",
      "",
      item.answer,
      "",
      "LEGAL VERIFICATION STATUS",
      item.verificationStatus ||
        "NOT_INDEPENDENTLY_VERIFIED",
      `Last verified: ${
        item.lastVerified || "Not yet independently verified"
      }`,
      "",
      "DISCLAIMER",
      "General legal information only. Verify applicable laws using official sources.",
    ].join("\n");

    const blob = new Blob(
      [content],
      { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "LawBuddy-Legal-Guidance.txt";

    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="legal-queries">

      {/* Page Header */}
      <div className="lq-header">
        <span className="lq-label">
          YOUR LEGAL ASSISTANT
        </span>

        <h2>My Legal Queries</h2>

        <p>
          Describe your situation and receive simple legal information.
        </p>
      </div>

      {/* Legal Query Form */}
      <form className="lq-form" onSubmit={handleSubmit}>

        <div className="lq-form-heading">
          <h3>Tell Us About Your Problem</h3>

          <p>
            Provide the details below to receive AI legal guidance.
          </p>
        </div>

        <label>Choose Category</label>

        <select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setTopic("");
          }}
          required
        >
          <option value="">Select a category</option>

          {Object.keys(categories).map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <label>Choose Legal Topic</label>

        <select
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          disabled={!category}
          required
        >
          <option value="">Select a topic</option>

          {(categories[category] || []).map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        {/* Selected Category and Topic */}
        <div className="lq-selected">

          <div>
            <small>SELECTED CATEGORY</small>
            <strong>{category || "Not selected"}</strong>
          </div>

          <div>
            <small>SELECTED TOPIC</small>
            <strong>{topic || "Not selected"}</strong>
          </div>

        </div>

        <label htmlFor="legal-description">
          Describe Your Problem
        </label>

        <textarea
          id="legal-description"
          value={description}
          onChange={(event) =>
            setDescription(event.target.value)
          }
          placeholder="Explain what happened. Include dates, amounts and other relevant details..."
          rows={7}
          required
        />

        <button
          className="lq-submit"
          type="submit"
          disabled={loading}
        >
          {loading
            ? "Generating Legal Guidance..."
            : "✦ Get AI Legal Guidance"}
        </button>

      </form>

      {/* Success or Error Message */}
      {message && (
        <div className="lq-message" role="status">
          {message}
        </div>
      )}

      {/* Previous Queries */}
      <section className="lq-history">

        <div className="lq-history-heading">

          <div>
            <span className="lq-label">YOUR ACTIVITY</span>
            <h3>Your Previous Queries</h3>
          </div>

          <span className="lq-count">
            {queries.length} Queries
          </span>

        </div>

        {queries.length === 0 ? (

          <div className="lq-empty">
            <h3>No previous queries yet</h3>
            <p>Your submitted questions will appear here.</p>
          </div>

        ) : (

          queries.map((item) => (

            <article className="lq-card" key={item.id}>

              {/* Query Information */}
              <div className="lq-card-top">

                <div>
                  <span className="lq-label">
                    {item.category}
                  </span>

                  <h4>{item.topic}</h4>
                </div>

                <span className="lq-status">
                  {item.status || "Submitted"}
                </span>

              </div>

              <p className="lq-question">
                <strong>Your Question:</strong>{" "}
                {item.description}
              </p>

              {item.answer && (
                <>

                  {/* Expand and Hide Answer */}
                  <button
                    className="lq-view"
                    type="button"
                    onClick={() =>
                      setExpanded(
                        expanded === item.id ? null : item.id
                      )
                    }
                  >
                    {expanded === item.id
                      ? "Hide AI Guidance ↑"
                      : "View AI Guidance ↓"}
                  </button>

                  {expanded === item.id && (

                    <div className="lq-answer">

                      <h4>⚖ LawBuddy AI Guidance</h4>

                      {/* Formatted AI Answer */}
                      <div className="lq-answer-text">

                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            a: ({ children, href }) => (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {children}
                              </a>
                            ),
                          }}
                        >
                          {item.answer || ""}
                        </ReactMarkdown>

                      </div>

                      {/* Legal Verification Panel */}
                      <div className="lq-verification">

                        <h4>
                          🛡 Legal Verification Status
                        </h4>

                        <p>
                          <strong>Status:</strong>{" "}
                          {item.verificationStatus ||
                            "NOT_INDEPENDENTLY_VERIFIED"}
                        </p>

                        <p>
                          <strong>Last verified:</strong>{" "}
                          {item.lastVerified ||
                            "Not yet independently verified"}
                        </p>

                        <p>
                          Legal information should be checked
                          against applicable official government
                          sources before relying on it.
                        </p>

                      </div>

                      {/* Disclaimer */}
                      <div className="lq-disclaimer">

                        <strong>Important Disclaimer</strong>

                        <p>
                          This is general legal information,
                          not a substitute for professional legal
                          advice. Verify laws, procedures and
                          fines using applicable official sources.
                        </p>

                      </div>

                      {/* Answer Actions */}
                      <div className="lq-actions">

                        <button
                          type="button"
                          onClick={() =>
                            copyAnswer(item.answer)
                          }
                        >
                          Copy Guidance
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            downloadAnswer(item)
                          }
                        >
                          Download Report
                        </button>

                      </div>

                    </div>

                  )}

                </>
              )}

            </article>

          ))

        )}

      </section>

    </div>
  );
}

export default LegalQueries;
