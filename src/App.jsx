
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
} from "firebase/auth";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import LegalQueries from "./LegalQueries";
import "./App.css";

const categories = [
  {
    id: "traffic",
    icon: "🚘",
    title: "Transport & Traffic Rules",
    description: "Traffic fines, challans, railway and parking rules.",
    image: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=900",
    topics: ["Traffic Fine Verification", "Driving Licence Rules", "Helmet & Seat Belt Rules", "Railway Passenger Rights", "Parking Disputes"],
  },
  {
    id: "banking",
    icon: "🏦",
    title: "Banking & Financial Rights",
    description: "UPI issues, refunds, bank complaints and tax rights.",
    image: "https://images.unsplash.com/photo-1444653614773-995cb1ef9efa?w=900",
    topics: ["UPI Payment Failed", "Wrong UPI Transfer", "ATM Cash Not Received", "Unauthorized Transactions", "Tax Notices & Refunds"],
  },
  {
    id: "consumer",
    icon: "🛒",
    title: "Consumer Rights & Services",
    description: "Shopping refunds, restaurant bills and defective products.",
    image: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=900",
    topics: ["Online Shopping Refund", "Defective Products", "Restaurant Bill Checker", "Duplicate Charges", "Consumer Complaints"],
  },
  {
    id: "employment",
    icon: "💼",
    title: "Employment, Education & Property",
    description: "Salary, education, rental and property disputes.",
    image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900",
    topics: ["Unpaid Salary", "Workplace Disputes", "Termination Issues", "College Fee Refunds", "Rental Deposit Disputes"],
  },
  {
    id: "cybercrime",
    icon: "🛡️",
    title: "Cybercrime & Digital Safety",
    description: "Online scams, phishing, impersonation and digital fraud.",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900",
    topics: ["Online Payment Scams", "Phishing Websites", "Social Media Impersonation", "Identity Misuse", "Cybercrime Reporting"],
  },
  {
    id: "government",
    icon: "🏛️",
    title: "Government Services & Citizen Rights",
    description: "Certificates, application delays and public grievances.",
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=900",
    topics: ["Certificate Delays", "Application Rejection", "Government Complaints", "Public Grievances", "Department Information"],
  },
];

function AuthPage({
  register = false,
  email,
  setEmail,
  password,
  setPassword,
  name,
  setName,
  message,
  setMessage,
  loading,
  handleAuth,
  goTo,
}) {
  async function handleForgotPassword() {
    if (!email.trim()) {
      setMessage("Enter your email address first.");
      return;
    }

    setMessage("");

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage("Password reset link sent. Please check your email.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <main className="auth-page">
      <button
        className="back-button auth-back"
        onClick={() => goTo("home")}
      >
        ← Back to Home
      </button>

      <div className="auth-card">
        <div className="auth-left">
          <div className="auth-logo">⚖</div>
          <h1>Law<span>Buddy</span></h1>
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
              className="submit-button"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : register
                  ? "Create Account"
                  : "Sign In"}
            </button>
          </form>

          {message && (
            <p className="message" role="status">
              {message}
            </p>
          )}

          {!register && (
            <button
              className="home-link"
              type="button"
              onClick={handleForgotPassword}
              disabled={loading}
            >
              Forgot Password?
            </button>
          )}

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
            className="home-link"
            type="button"
            onClick={() => goTo("home")}
          >
            Return to Home
          </button>
        </div>
      </div>
    </main>
  );
}

function App() {
  const [page, setPage] = useState("home");
  const [selected, setSelected] = useState(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const [message, setMessage] = useState("");
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setProfile(null);

      if (currentUser) {
        try {
          const userRef = doc(db, "users", currentUser.uid);
          const userSnap = await getDoc(userRef);

          if (userSnap.exists()) {
            setProfile(userSnap.data());
          }
        } catch (error) {
          console.error("Unable to load profile:", error);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  function goTo(next) {
    setMessage("");
    setPage(next);
    window.scrollTo(0, 0);
  }

  function openCategory(category) {
    setSelected(category);
    goTo("category");
  }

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
        setProfile(null);
        setPassword("");

        goTo("login");

        setMessage(
          "Account created! Please check your email and verify it before logging in."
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
          setProfile(null);

          setMessage(
            "Please verify your email before logging in. Check your inbox."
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

        const userSnap = await getDoc(
          doc(db, "users", credential.user.uid)
        );

        if (userSnap.exists()) {
          setProfile(userSnap.data());
        }

        setMessage("Login successful!");
        goTo("dashboard");
      }
    } catch (error) {
      console.error("Authentication error:", error);

      setMessage(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);

    try {
      await signOut(auth);

      setUser(null);
      setProfile(null);
      setEmail("");
      setPassword("");

      goTo("home");
    } catch (error) {
      setMessage(
        error.message || "Unable to log out. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function Header() {
    return (
      <header className="navbar">
        <button className="brand" onClick={() => goTo("home")}>
          <span className="brand-symbol">⚖</span>
          <span>
            <strong>Law<span>Buddy</span></strong>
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

  function CategoryCard({ category }) {
    return (
      <button
        className="category-card"
        onClick={() => openCategory(category)}
      >
        <div className="card-image">
          <img
            src={category.image}
            alt={category.title}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.visibility = "hidden";
            }}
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

  function HomePage() {
    return (
      <>
        <Header />

        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">YOUR EVERYDAY LEGAL ASSISTANT</span>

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
              <button onClick={() => goTo("explore")}>Get Help →</button>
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
                <span className="section-label">EXPLORE LAWBUDDY</span>
                <h2>How Can We Help You?</h2>
                <p>Choose a category to explore your legal questions.</p>
              </div>

              <button
                className="outline-button"
                onClick={() => goTo("explore")}
              >
                View All Categories →
              </button>
            </div>

            <div className="category-grid">
              {categories.map((category) => (
                <CategoryCard key={category.id} category={category} />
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

  function ExplorePage() {
    return (
      <>
        <Header />

        <main className="inner-page">
          <span className="section-label">LAWBUDDY SERVICES</span>
          <h1>Explore Legal Categories</h1>

          <p className="page-description">
            Select a category to understand your rights and available procedures.
          </p>

          <div className="category-grid">
            {categories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        </main>

        <Footer />
      </>
    );
  }

  function CategoryPage() {
    if (!selected) return <ExplorePage />;

    return (
      <>
        <Header />

        <main className="inner-page">
          <button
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

          <h2 className="topics-heading">Explore Common Problems</h2>

          <div className="topic-grid">
            {selected.topics.map((topic) => (
              <button
                className="topic-card"
                key={topic}
                onClick={() => {
                  if (!user) {
                    setMessage("Please log in to submit a legal query.");
                    goTo("login");
                    return;
                  }

                 setSelected({
  category: selected.title,
  topic: topic,
});
goTo("queries");
                }}
              >
                <span>⚖</span>
                <strong>{topic}</strong>
                <small>Submit a legal query →</small>
              </button>
            ))}
          </div>

          <div className="legal-notice">
            <strong>Important</strong>
            <p>
              Laws may differ by state and jurisdiction. Always verify the
              applicable rule through an official source.
            </p>
          </div>
        </main>

        <Footer />
      </>
    );
  }

  function DashboardPage() {
    return (
      <>
        <Header />

        <main className="inner-page">
          <span className="section-label">PERSONAL SPACE</span>

          <h1>My Dashboard</h1>

          <p className="page-description">
            Welcome, {profile?.name || user?.displayName || user?.email || "User"}!
          </p>

          <button
            className="submit-button"
            onClick={() => goTo("queries")}
          >
            My Legal Queries →
          </button>

          <div className="dashboard-grid">
            {["Saved Cases", "Legal Reports", "Documents", "Legal Updates"].map(
              (item, index) => (
                <div className="dashboard-card" key={item}>
                  <span>{["📁", "📄", "☁️", "🔔"][index]}</span>
                  <h2>0</h2>
                  <p>{item}</p>
                </div>
              )
            )}
          </div>

          <div className="legal-notice">
            <strong>My Profile</strong>

            {profile ? (
              <>
                <p>
                  <strong>Full Name:</strong>{" "}
                  {profile.name || "Not available"}
                </p>

                <p>
                  <strong>Email:</strong>{" "}
                  {profile.email || user?.email || "Not available"}
                </p>

                <p>
                  <strong>User ID:</strong>{" "}
                  {user?.uid || "Not available"}
                </p>

                <p>
                  <strong>Email Verified:</strong>{" "}
                  {user?.emailVerified ? "Yes" : "No"}
                </p>

                <p>
                  <strong>Account Created:</strong>{" "}
                  {profile.createdAt?.toDate
                    ? profile.createdAt.toDate().toLocaleDateString()
                    : "Not available"}
                </p>
              </>
            ) : (
              <p>Loading your profile information...</p>
            )}
          </div>
        </main>

        <Footer />
      </>
    );
  }

  function InformationPage({ title, description }) {
    return (
      <>
        <Header />

        <main className="inner-page information-page">
          <span className="section-label">LAWBUDDY</span>
          <h1>{title}</h1>

          <p className="page-description">{description}</p>

          <button
            className="submit-button"
            onClick={() => goTo("explore")}
          >
            Explore Categories →
          </button>
        </main>

        <Footer />
      </>
    );
  }

  if (page === "login") {
    return (
      <AuthPage
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        name={name}
        setName={setName}
        message={message}
        setMessage={setMessage}
        loading={loading}
        handleAuth={handleAuth}
        goTo={goTo}
      />
    );
  }

  if (page === "register") {
    return (
      <AuthPage
        register={true}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        name={name}
        setName={setName}
        message={message}
        setMessage={setMessage}
        loading={loading}
        handleAuth={handleAuth}
        goTo={goTo}
      />
    );
  }

  if (page === "dashboard") {
    return user ? (
      <DashboardPage />
    ) : (
      <AuthPage
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        name={name}
        setName={setName}
        message={message}
        setMessage={setMessage}
        loading={loading}
        handleAuth={handleAuth}
        goTo={goTo}
      />
    );
  }

  if (page === "queries") {
    return user ? (
      <>
        <Header />
        <main className="inner-page">
          <button
            className="back-button"
            onClick={() => goTo("dashboard")}
          >
            ← Back to Dashboard
          </button>

          <LegalQueries
  selectedCategory={selected?.category || ""}
  selectedTopic={selected?.topic || ""}
  goTo={goTo}
/>
        </main>
        <Footer />
      </>
    ) : (
      <AuthPage
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        name={name}
        setName={setName}
        message={message}
        setMessage={setMessage}
        loading={loading}
        handleAuth={handleAuth}
        goTo={goTo}
      />
    );
  }

  if (page === "explore") return <ExplorePage />;
  if (page === "category") return <CategoryPage />;

  if (page === "legal") {
    return (
      <InformationPage
        title="Legal Information"
        description="Explore everyday legal rules, rights and procedures in simple language."
      />
    );
  }

  if (page === "about") {
    return (
      <InformationPage
        title="About LawBuddy"
        description="LawBuddy aims to make everyday legal information understandable and accessible across India."
      />
    );
  }

  return <HomePage />;
}

export default App;
