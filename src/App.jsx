
import { useState, useEffect } from "react";
import { auth, db } from "./firebase";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";

import {
  doc,
  setDoc,
  serverTimestamp,
  collection,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";

import LegalQueries from "./LegalQueries";
import "./App.css";

// ================= CATEGORIES =================

const categories = [
  {
    id: "traffic",
    icon: "🚘",
    title: "Transport & Traffic Rules",
    description: "Traffic fines, challans, railway and parking rules.",
    image: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=900",
    topics: [
      "Traffic Fine Verification",
      "Driving Licence Rules",
      "Helmet & Seat Belt Rules",
      "Railway Passenger Rights",
      "Parking Disputes",
    ],
  },
  {
    id: "banking",
    icon: "🏦",
    title: "Banking & Financial Rights",
    description: "UPI issues, refunds, bank complaints and tax rights.",
    image: "https://images.unsplash.com/photo-1444653614773-995cb1ef9efa?w=900",
    topics: [
      "UPI Payment Failed",
      "Wrong UPI Transfer",
      "ATM Cash Not Received",
      "Unauthorized Transactions",
      "Tax Notices & Refunds",
    ],
  },
  {
    id: "consumer",
    icon: "🛒",
    title: "Consumer Rights & Services",
    description: "Shopping refunds, restaurant bills and defective products.",
    image: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=900",
    topics: [
      "Online Shopping Refund",
      "Defective Products",
      "Restaurant Bill Checker",
      "Duplicate Charges",
      "Consumer Complaints",
    ],
  },
  {
    id: "employment",
    icon: "💼",
    title: "Employment, Education & Property",
    description: "Salary, education, rental and property disputes.",
    image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900",
    topics: [
      "Unpaid Salary",
      "Workplace Disputes",
      "Termination Issues",
      "College Fee Refunds",
      "Rental Deposit Disputes",
    ],
  },
  {
    id: "cybercrime",
    icon: "🛡️",
    title: "Cybercrime & Digital Safety",
    description: "Online scams, phishing, impersonation and digital fraud.",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900",
    topics: [
      "Online Payment Scams",
      "Phishing Websites",
      "Social Media Impersonation",
      "Identity Misuse",
      "Cybercrime Reporting",
    ],
  },
  {
    id: "government",
    icon: "🏛️",
    title: "Government Services & Citizen Rights",
    description: "Certificates, application delays and public grievances.",
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=900",
    topics: [
      "Certificate Delays",
      "Application Rejection",
      "Government Complaints",
      "Public Grievances",
      "Department Information",
    ],
  },
];

// ================= AUTH PAGE =================

function AuthPage({
  register,
  email,
  setEmail,
  password,
  setPassword,
  name,
  setName,
  message,
  loading,
  handleAuth,
  handleGoogleLogin,
  goTo,
}) {
  async function forgotPassword() {
    if (!email.trim()) {
      alert("Please enter your email address.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      alert("Password reset link sent to your email.");
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <main className="auth-page">
      <button
        type="button"
        className="back-button auth-back"
        onClick={() => goTo("home")}
      >
        ← Back to Home
      </button>

      <div className="auth-card">
        <div className="auth-left">
          <div className="auth-logo">⚖</div>
          <h1>
            Law<span>Buddy</span>
          </h1>
          <p>Know the Rules Before You Break Them.</p>
          <div className="auth-decoration">⚖</div>
        </div>

        <div className="auth-right">
          <h2>{register ? "Create Account" : "Welcome Back!"}</h2>

          <p>
            {register
              ? "Create your LawBuddy account."
              : "Sign in to continue to LawBuddy."}
          </p>

          <form onSubmit={(event) => handleAuth(event, register)}>
            {register && (
              <>
                <label>Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </>
            )}

            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              minLength={6}
              required
            />

            <button
              type="submit"
              className="submit-button"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : register
                  ? "Create Account"
                  : "Sign In"}
            </button>
          </form>

          {!register && (
            <>
              <div className="auth-divider">OR</div>

              <button
                type="button"
                className="google-login-button"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <svg viewBox="0 0 48 48" width="21" height="21">
                  <path
                    fill="#4285F4"
                    d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 44c5.4 0 10-1.8 13.4-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.7 1.9-5.2 0-9.7-3.5-11.3-8.2H5.8v5.3A20 20 0 0 0 24 44Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12.7 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 17.9l6.9-5.2Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M24 12.1c3 0 5.7 1 7.8 3l5.8-5.8C34.1 6 29.4 4 24 4A20 20 0 0 0 5.8 15l6.9 5.3c1.6-4.7 6.1-8.2 11.3-8.2Z"
                  />
                </svg>
                Continue with Google
              </button>

              <button
                type="button"
                className="home-link"
                onClick={forgotPassword}
              >
                Forgot Password?
              </button>
            </>
          )}

          {message && <p className="message">{message}</p>}

          <div className="auth-switch">
            {register
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={() => goTo(register ? "login" : "register")}
            >
              {register ? "Sign In" : "Register"}
            </button>
          </div>

          <button
            type="button"
            className="home-link"
            onClick={() => goTo("home")}
          >
            Return to Home
          </button>
        </div>
      </div>
    </main>
  );
}

// ================= HEADER =================

function Header({ goTo, user, handleLogout, loading }) {
  return (
    <header className="navbar">
      <button
        type="button"
        className="brand"
        onClick={() => goTo("home")}
      >
        <span className="brand-symbol">⚖</span>
        <span>
          <strong>
            Law<span>Buddy</span>
          </strong>
          <small>Know the Rules Before You Break Them.</small>
        </span>
      </button>

      <nav className="nav-links">
        <button onClick={() => goTo("home")}>Home</button>
        <button onClick={() => goTo("explore")}>Explore</button>
        <button onClick={() => goTo("legal")}>Legal Info</button>
        <button onClick={() => goTo("about")}>About</button>
      </nav>

      <div className="nav-actions">
        {user ? (
          <>
            <button
              className="login-button"
              onClick={() => goTo("dashboard")}
            >
              Dashboard
            </button>

            <button
              className="login-button"
              onClick={handleLogout}
              disabled={loading}
            >
              {loading ? "Please wait..." : "Logout"}
            </button>
          </>
        ) : (
          <button
            className="login-button"
            onClick={() => goTo("login")}
          >
            Login
          </button>
        )}
      </div>
    </header>
  );
}

// ================= FOOTER =================

function Footer() {
  return (
    <footer className="footer">
      <div>
        <h2>⚖ LawBuddy</h2>
        <p>Know the Rules Before You Break Them.</p>
      </div>

      <p>Simple legal information for everyday life in India.</p>
      <p>© 2026 LawBuddy</p>
    </footer>
  );
}

// ================= CATEGORY CARD =================

function CategoryCard({ category, openCategory }) {
  return (
    <button
      type="button"
      className="category-card"
      onClick={() => openCategory(category)}
    >
      <div className="card-image">
        <img
          src={category.image}
          alt={category.title}
          loading="lazy"
        />
        <span className="card-icon">{category.icon}</span>
      </div>

      <div className="card-content">
        <h3>{category.title}</h3>
        <p>{category.description}</p>
        <span className="explore-link">Explore Category →</span>
      </div>
    </button>
  );
}

// ================= LEGAL QUERIES PAGE =================

function QueriesPage({ selected, selectedTopic, goTo, headerProps }) {
  return (
    <>
      <Header {...headerProps} />

      <main className="inner-page">
        <button
          type="button"
          className="back-button"
          onClick={() => goTo("category")}
        >
          ← Back to Topics
        </button>

        <LegalQueries
          selectedCategory={selected?.title || ""}
          selectedTopic={selectedTopic}
          goTo={goTo}
        />
      </main>

      <Footer />
    </>
  );
}

// ================= MAIN APP =================

function App() {
  const [page, setPage] = useState("home");
  const [selected, setSelected] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const [dashboardCounts, setDashboardCounts] = useState({
    savedCases: 0,
    legalReports: 0,
  });

  // Listen for Firebase authentication changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  // Live Firestore dashboard counts
  useEffect(() => {
    if (!user) {
      setDashboardCounts({
        savedCases: 0,
        legalReports: 0,
      });
      return;
    }

    const queriesRef = collection(db, "legalQueries");

    const userQueries = query(
      queriesRef,
      where("userId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      userQueries,
      (snapshot) => {
        const questions = snapshot.docs.map((document) =>
          document.data()
        );

        setDashboardCounts({
          savedCases: questions.length,
          legalReports: questions.filter(
            (item) =>
              typeof item.answer === "string" &&
              item.answer.trim().length > 0
          ).length,
        });
      },
      (error) => {
        console.error("Dashboard loading error:", error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Page navigation
  function goTo(next) {
    setMessage("");
    setPage(next);
    window.scrollTo(0, 0);
  }

  function openCategory(category) {
    setSelected(category);
    setSelectedTopic("");
    goTo("category");
  }

  // Email registration and login
  async function handleAuth(event, register) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (register) {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        const userName = name.trim();

        if (userName) {
          await updateProfile(credential.user, {
            displayName: userName,
          });
        }

        await setDoc(doc(db, "users", credential.user.uid), {
          uid: credential.user.uid,
          name: userName,
          email: email.trim(),
          createdAt: serverTimestamp(),
          emailVerified: false,
        });

        await sendEmailVerification(credential.user);
        await signOut(auth);

        setUser(null);
        setPassword("");
        setPage("login");

        setMessage(
          "Account created! Please verify your email before logging in."
        );
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await credential.user.reload();

        if (!credential.user.emailVerified) {
          await signOut(auth);
          setUser(null);

          setMessage(
            "Please verify your email before logging in."
          );
          return;
        }

        setUser(credential.user);

        await setDoc(
          doc(db, "users", credential.user.uid),
          {
            uid: credential.user.uid,
            name: credential.user.displayName || "",
            email: credential.user.email,
            emailVerified: true,
            lastLoginAt: serverTimestamp(),
          },
          { merge: true }
        );

        setPage("dashboard");
      }
    } catch (error) {
      console.error("Authentication error:", error);
      setMessage(error.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  // Google login
  
async function handleGoogleLogin() {
  setLoading(true);
  setMessage("");

  try {
    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account",
    });

    provider.addScope("email");
    provider.addScope("profile");

    const result = await signInWithPopup(auth, provider);

    const currentUser = result.user;

    // Update the login state immediately
    setUser(currentUser);
    setPage("dashboard");

    // Save user profile separately
    try {
      await setDoc(
        doc(db, "users", currentUser.uid),
        {
          uid: currentUser.uid,
          name: currentUser.displayName || "",
          email: currentUser.email || "",
          emailVerified: currentUser.emailVerified,
          lastLoginAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (profileError) {
      console.error("Profile saving error:", profileError);
    }

  } catch (error) {
    console.error("Google Login Error:", error);

    setMessage(
      error.code
        ? `${error.code}: ${error.message}`
        : "Google login failed. Please try again."
    );
  } finally {
    setLoading(false);
  }
}


  // Logout
  async function handleLogout() {
    setLoading(true);

    try {
      await signOut(auth);
      setUser(null);
      setSelected(null);
      setSelectedTopic("");
      setPage("home");
    } catch (error) {
      console.error("Logout error:", error);
      setMessage(error.message || "Unable to log out.");
    } finally {
      setLoading(false);
    }
  }

  const headerProps = {
    goTo,
    user,
    handleLogout,
    loading,
  };

  const authProps = {
    email,
    setEmail,
    password,
    setPassword,
    name,
    setName,
    message,
    loading,
    handleAuth,
    handleGoogleLogin,
    goTo,
  };

  // LOGIN
  if (page === "login") {
    return <AuthPage {...authProps} register={false} />;
  }

  // REGISTER
  if (page === "register") {
    return <AuthPage {...authProps} register={true} />;
  }

  // DASHBOARD
  if (page === "dashboard") {
    if (!user) {
      return <AuthPage {...authProps} register={false} />;
    }

    const dashboardItems = [
      {
        title: "Saved Cases",
        count: dashboardCounts.savedCases,
        icon: "📁",
      },
      {
        title: "Legal Reports",
        count: dashboardCounts.legalReports,
        icon: "📄",
      },
      {
        title: "Documents",
        count: 0,
        icon: "☁️",
      },
      {
        title: "Legal Updates",
        count: 0,
        icon: "🔔",
      },
    ];

    return (
      <>
        <Header {...headerProps} />

        <main className="inner-page">
          <span className="section-label">PERSONAL SPACE</span>

          <h1>My Dashboard</h1>

          <p className="page-description">
            Welcome, {user.displayName || user.email}!
          </p>

          <div className="dashboard-grid">
            {dashboardItems.map((item) => (
              <div className="dashboard-card" key={item.title}>
                <span>{item.icon}</span>
                <h2>{item.count}</h2>
                <p>{item.title}</p>
              </div>
            ))}
          </div>

          <div className="legal-notice">
            <strong>Your LawBuddy Activity</strong>
            <p>
              Your saved legal questions and generated answers
              are counted automatically from your account.
            </p>
          </div>
        </main>

        <Footer />
      </>
    );
  }

  // EXPLORE
  if (page === "explore") {
    return (
      <>
        <Header {...headerProps} />

        <main className="inner-page">
          <span className="section-label">LAWBUDDY SERVICES</span>

          <h1>Explore Legal Categories</h1>

          <p className="page-description">
            Select a category to understand your rights and available procedures.
          </p>

          <div className="category-grid">
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                openCategory={openCategory}
              />
            ))}
          </div>
        </main>

        <Footer />
      </>
    );
  }

  // SELECTED CATEGORY
  if (page === "category") {
    if (!selected) {
      return (
        <>
          <Header {...headerProps} />

          <main className="inner-page">
            <h1>Select a Category</h1>

            <div className="category-grid">
              {categories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  openCategory={openCategory}
                />
              ))}
            </div>
          </main>

          <Footer />
        </>
      );
    }

    return (
      <>
        <Header {...headerProps} />

        <main className="inner-page">
          <button
            type="button"
            className="back-button"
            onClick={() => goTo("explore")}
          >
            ← Back to Categories
          </button>

          <section className="detail-banner">
            <div>
              <span className="eyebrow">LAWBUDDY ASSISTANCE</span>
              <h1>{selected.title}</h1>
              <p>{selected.description}</p>
            </div>

            <span className="detail-icon">{selected.icon}</span>
          </section>

          <h2 className="topics-heading">
            Explore Common Problems
          </h2>

          <div className="topic-grid">
            {selected.topics.map((topic) => (
              <button
                type="button"
                className="topic-card"
                key={topic}
                onClick={() => {
                  console.log("Selected category:", selected.title);
                  console.log("Selected topic:", topic);

                  setSelectedTopic(topic);
                  setPage("queries");
                  window.scrollTo(0, 0);
                }}
              >
                <span>⚖</span>
                <strong>{topic}</strong>
                <small>Describe your problem →</small>
              </button>
            ))}
          </div>

          <div className="legal-notice">
            <strong>Important</strong>
            <p>
              Laws may differ by state and jurisdiction. Always verify
              the applicable rule through an official source.
            </p>
          </div>
        </main>

        <Footer />
      </>
    );
  }

  // DESCRIBE YOUR PROBLEM
  if (page === "queries") {
    return (
      <QueriesPage
        selected={selected}
        selectedTopic={selectedTopic}
        goTo={goTo}
        headerProps={headerProps}
      />
    );
  }

  // LEGAL INFORMATION
  if (page === "legal") {
    return (
      <>
        <Header {...headerProps} />

        <main className="inner-page">
          <h1>Legal Information</h1>

          <p className="page-description">
            Explore everyday legal rules, rights and procedures in simple language.
          </p>
        </main>

        <Footer />
      </>
    );
  }

  // ABOUT
  if (page === "about") {
    return (
      <>
        <Header {...headerProps} />

        <main className="inner-page">
          <h1>About LawBuddy</h1>

          <p className="page-description">
            LawBuddy aims to make everyday legal information understandable
            and accessible across India.
          </p>
        </main>

        <Footer />
      </>
    );
  }

  // HOME PAGE
  return (
    <>
      <Header {...headerProps} />

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">
            YOUR EVERYDAY LEGAL ASSISTANT
          </span>

          <h1>
            Know the Rules
            <br />
            Before You <span>Break Them.</span>
          </h1>

          <p>
            Everyday problems meet clear legal guidance.
            Understand your rights and discover the right next step.
          </p>

          <div className="hero-search">
            <span>⌕</span>
            <input placeholder="Search your legal problem..." />

            <button
              type="button"
              onClick={() => goTo("explore")}
            >
              Get Help →
            </button>
          </div>

          <div className="hero-points">
            <span>✓ Simple explanations</span>
            <span>✓ Official sources</span>
            <span>✓ India first</span>
          </div>
        </div>

        <div className="hero-art">
          <div className="justice-symbol">⚖</div>
          <h2>Know Your Rights.</h2>
          <p>Make Informed Decisions.</p>
        </div>
      </section>

      <main>
        <section className="section">
          <div className="section-heading">
            <div>
              <span className="section-label">
                EXPLORE LAWBUDDY
              </span>

              <h2>How Can We Help You?</h2>

              <p>
                Choose a category to explore your legal questions.
              </p>
            </div>

            <button
              type="button"
              className="outline-button"
              onClick={() => goTo("explore")}
            >
              View All Categories →
            </button>
          </div>

          <div className="category-grid">
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                openCategory={openCategory}
              />
            ))}
          </div>
        </section>

        <section className="how-section">
          <span className="section-label">SIMPLE PROCESS</span>
          <h2>How LawBuddy Works</h2>

          <div className="steps">
            <div className="step">
              <span>01</span>
              <h3>Find Your Problem</h3>
              <p>Choose your everyday legal situation.</p>
            </div>

            <div className="step">
              <span>02</span>
              <h3>Understand the Rules</h3>
              <p>Learn about relevant laws and rights.</p>
            </div>

            <div className="step">
              <span>03</span>
              <h3>Take the Right Action</h3>
              <p>Understand the next steps and procedures.</p>
            </div>
          </div>
        </section>

        <section className="trust-section">
          <span className="trust-icon">✓</span>

          <div>
            <h3>Reliable Legal Information Matters</h3>

            <p>
              LawBuddy aims to explain rules using official sources,
              jurisdiction details and verification dates.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default App;
