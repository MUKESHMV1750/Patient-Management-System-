import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../services/api';
import './landing.css';

export default function Landing() {
  const token = useSelector((s) => s.auth.token);
  const [menuOpen, setMenuOpen] = useState(false);

  // Contact Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 4000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/messages', formData);
      showToast(
        `Thank you, ${formData.name || 'there'}! Your inquiry has been sent to our clinical team.`
      );
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
      });
    } catch (err) {
      showToast(`Could not send message: ${err.message || 'Network error'}`);
    }
  };

  const selectDoctor = (doctorName) => {
    setFormData((prev) => ({
      ...prev,
      subject: `Appointment with ${doctorName}`,
    }));
    const contactElem = document.getElementById('contact');
    if (contactElem) {
      contactElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="landing-page">
      {/* Top Announcement Bar */}
      <div className="announcement">
        <div className="wrap">
          <span>✉ care@medicare.example</span>
          <span>☎ +91 98765 43210 &nbsp; · &nbsp; Mon–Sat, 9:00 AM–6:00 PM</span>
        </div>
      </div>

      {/* Main Header / Navigation */}
      <header>
        <div className="wrap nav">
          <a className="brand" href="#home">
            Medi<span>Care.</span>
          </a>

          <button
            className="menu"
            id="menu"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>

          <nav className={`links ${menuOpen ? 'open' : ''}`} id="links">
            <a href="#home" onClick={() => setMenuOpen(false)}>
              Home
            </a>
            <a href="#about" onClick={() => setMenuOpen(false)}>
              About
            </a>
            <a href="#services" onClick={() => setMenuOpen(false)}>
              Services
            </a>
            <a href="#doctors" onClick={() => setMenuOpen(false)}>
              Doctors
            </a>
            <a href="#contact" onClick={() => setMenuOpen(false)}>
              Contact
            </a>
          </nav>

          {/* Single Clean Log In Button */}
          <div className="nav-actions">
            <Link to={token ? '/dashboard' : '/login'} className="btn primary">
              {token ? 'Dashboard ↗' : 'Log In ↗'}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 1. HERO SECTION */}
        <section className="hero" id="home">
          <div className="wrap">
            <div className="hero-shell">
              <div className="hero-copy">
                <div className="kicker">Compassionate care. Better health.</div>
                <h1>
                  Healthcare that puts <em>you first.</em>
                </h1>
                <p>
                  Find trusted medical professionals, manage your appointments, and take control of your health with a
                  simpler patient-care experience.
                </p>
                <div className="actions">
                  <a className="btn primary" href="#contact">
                    Book an Appointment ↗
                  </a>
                  <a className="btn outline" href="#about">
                    Discover MediCare
                  </a>
                </div>
                <div className="trust">
                  <div className="avatars">
                    <img
                      src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=100&q=80"
                      alt="Doctor avatar"
                    />
                    <img
                      src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=100&q=80"
                      alt="Doctor avatar"
                    />
                    <img
                      src="https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=100&q=80"
                      alt="Doctor avatar"
                    />
                  </div>
                  <span>
                    <strong>Care from real specialists</strong>
                    <br />
                    Professional support at every step
                  </span>
                </div>
              </div>

              <div className="hero-image">
                <img
                  src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=1100&q=90"
                  alt="Female doctor in a white coat in a bright clinical setting"
                />
                <div className="floating float-one">
                  ✚ Patient-centred care
                  <small>Thoughtful support, every visit</small>
                </div>
                <div className="floating float-two">
                  <span className="float-icon">♡</span>
                  <span>
                    Trusted care
                    <small>Made simple for you</small>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ABOUT SECTION - Cleaned layout with dedicated image classes */}
        <section className="section" id="about">
          <div className="wrap about-grid">
            <div className="about-pics">
              <img
                className="about-main-img"
                src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=90"
                alt="Doctor consulting a patient in a clinic"
              />
              <img
                className="about-sub-img"
                src="https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=500&q=85"
                alt="Medical professional caring for a patient"
              />
              <div className="experience">
                <strong>10+</strong>
                Years of care experience
              </div>
            </div>

            <div className="about-text">
              <div className="kicker">About MediCare</div>
              <h2>A better healthcare experience begins with trust.</h2>
              <p>
                MediCare brings essential patient services together in one convenient place. Discover experienced
                doctors, request appointments, and stay connected with your care team.
              </p>
              <p>
                We believe healthcare should feel personal, clear, and accessible. Our approach is built around your
                comfort and wellbeing.
              </p>
              <div className="ticks">
                <span>Experienced specialists</span>
                <span>Simple appointment requests</span>
                <span>Patient-first service</span>
                <span>Helpful care coordination</span>
              </div>
              <a className="btn primary" href="#services">
                Explore our services ↗
              </a>
            </div>
          </div>
        </section>

        {/* 3. SERVICES SECTION */}
        <section className="section services" id="services">
          <div className="wrap">
            <div className="section-title">
              <div className="kicker">What we offer</div>
              <h2>Care and convenience, connected</h2>
              <p>Explore services designed to make managing your healthcare easier.</p>
            </div>

            <div className="service-grid">
              <article className="service">
                <div className="service-photo">
                  <img
                    src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=900&q=85"
                    alt="Doctor consulting with a patient"
                  />
                </div>
                <div className="service-icon">▣</div>
                <h3>Appointment Booking</h3>
                <p>Find a specialist and send an appointment request with just a few simple steps.</p>
                <a className="more" href="#contact">
                  Request an appointment →
                </a>
              </article>

              <article className="service">
                <div className="service-photo">
                  <img
                    src="https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=900&q=85"
                    alt="Pharmacist arranging medicine"
                  />
                </div>
                <div className="service-icon">✚</div>
                <h3>Online Pharmacy</h3>
                <p>Get convenient access to pharmacy-related support and medication information.</p>
                <a className="more" href="#contact">
                  Explore pharmacy →
                </a>
              </article>

              <article className="service">
                <div className="service-photo">
                  <img
                    src="https://images.unsplash.com/photo-1581056771107-24ca5f033842?auto=format&fit=crop&w=900&q=85"
                    alt="Medical team working together"
                  />
                </div>
                <div className="service-icon">♡</div>
                <h3>Doctor Community</h3>
                <p>Explore our medical professionals and connect with the right specialist for your needs.</p>
                <a className="more" href="#doctors">
                  Meet our doctors →
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* 4. DOCTORS SECTION */}
        <section className="section" id="doctors">
          <div className="wrap">
            <div className="doctors-head">
              <div className="section-title">
                <div className="kicker">Our medical team</div>
                <h2>Meet the doctors who care</h2>
                <p>Browse our specialist profiles and choose a doctor for your appointment request.</p>
              </div>
              <a className="btn outline" href="#contact">
                Book a consultation ↗
              </a>
            </div>

            <div className="doctor-grid">
              <article className="doctor">
                <div className="portrait">
                  <img
                    src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=750&q=90"
                    alt="Dr. James Wilson"
                  />
                </div>
                <div className="doctor-info">
                  <h3>Dr. James Wilson</h3>
                  <div className="specialty">Cardiologist</div>
                  <div className="doctor-meta">
                    <span>★ 4.9 Patient rating</span>
                    <span>12 years experience</span>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => selectDoctor('Dr. James Wilson (Cardiologist)')}
                  >
                    Request Appointment
                  </button>
                </div>
              </article>

              <article className="doctor">
                <div className="portrait">
                  <img
                    src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=750&q=90"
                    alt="Dr. Sarah Johnson"
                  />
                </div>
                <div className="doctor-info">
                  <h3>Dr. Sarah Johnson</h3>
                  <div className="specialty">General Physician</div>
                  <div className="doctor-meta">
                    <span>★ 4.8 Patient rating</span>
                    <span>10 years experience</span>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => selectDoctor('Dr. Sarah Johnson (General Physician)')}
                  >
                    Request Appointment
                  </button>
                </div>
              </article>

              <article className="doctor">
                <div className="portrait">
                  <img
                    src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=750&q=90"
                    alt="Dr. Michael Chen"
                  />
                </div>
                <div className="doctor-info">
                  <h3>Dr. Michael Chen</h3>
                  <div className="specialty">Neurologist</div>
                  <div className="doctor-meta">
                    <span>★ 4.9 Patient rating</span>
                    <span>14 years experience</span>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => selectDoctor('Dr. Michael Chen (Neurologist)')}
                  >
                    Request Appointment
                  </button>
                </div>
              </article>

              <article className="doctor">
                <div className="portrait">
                  <img
                    src="https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=750&q=90"
                    alt="Dr. Emily Davis"
                  />
                </div>
                <div className="doctor-info">
                  <h3>Dr. Emily Davis</h3>
                  <div className="specialty">Pediatrician</div>
                  <div className="doctor-meta">
                    <span>★ 4.7 Patient rating</span>
                    <span>9 years experience</span>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => selectDoctor('Dr. Emily Davis (Pediatrician)')}
                  >
                    Request Appointment
                  </button>
                </div>
              </article>

              <article className="doctor">
                <div className="portrait">
                  <img
                    src="https://images.unsplash.com/photo-1614608682850-e0d6ed316d47?auto=format&fit=crop&w=750&q=90"
                    alt="Dr. Robert Miller"
                  />
                </div>
                <div className="doctor-info">
                  <h3>Dr. Robert Miller</h3>
                  <div className="specialty">Orthopedic Surgeon</div>
                  <div className="doctor-meta">
                    <span>★ 4.8 Patient rating</span>
                    <span>15 years experience</span>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => selectDoctor('Dr. Robert Miller (Orthopedic Surgeon)')}
                  >
                    Request Appointment
                  </button>
                </div>
              </article>

              <article className="doctor">
                <div className="portrait">
                  <img
                    src="https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=750&q=90"
                    alt="Dr. Olivia Martin"
                  />
                </div>
                <div className="doctor-info">
                  <h3>Dr. Olivia Martin</h3>
                  <div className="specialty">Dermatologist</div>
                  <div className="doctor-meta">
                    <span>★ 4.9 Patient rating</span>
                    <span>11 years experience</span>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => selectDoctor('Dr. Olivia Martin (Dermatologist)')}
                  >
                    Request Appointment
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 5. CTA BANNER */}
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="cta">
              <div>
                <h2>Your health deserves attention from the right team.</h2>
                <p>Take the next step. Send an appointment request today.</p>
              </div>
              <a className="btn" href="#contact">
                Get Started ↗
              </a>
            </div>
          </div>
        </section>

        {/* 6. CONTACT SECTION */}
        <section className="section contact" id="contact">
          <div className="wrap">
            <div className="section-title">
              <div className="kicker">Contact us</div>
              <h2>How can we help you today?</h2>
              <p>Send a message to our team and we will get back to you.</p>
            </div>

            <div className="contact-grid">
              <aside className="contact-panel">
                <h3>Let's talk about your care</h3>
                <p>Our patient support team is ready to help with your questions and appointment requests.</p>
                <div className="contact-line">
                  <i>⌖</i>
                  <div>
                    <b>Visit us</b>
                    Chennai, Tamil Nadu, India
                  </div>
                </div>
                <div className="contact-line">
                  <i>☎</i>
                  <div>
                    <b>Call us</b>
                    +91 98765 43210
                  </div>
                </div>
                <div className="contact-line">
                  <i>✉</i>
                  <div>
                    <b>Email</b>
                    care@medicare.example
                  </div>
                </div>
                <div className="contact-line">
                  <i>◷</i>
                  <div>
                    <b>Working hours</b>
                    Monday – Saturday, 9 AM – 6 PM
                  </div>
                </div>
              </aside>

              <form className="form-panel" id="contactForm" onSubmit={handleSubmit}>
                <h3>Send us a message</h3>
                <p>Complete the form below and our team will contact you.</p>

                <div className="form-row">
                  <div className="field">
                    <label htmlFor="name">FULL NAME</label>
                    <input
                      id="name"
                      name="name"
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="email">EMAIL ADDRESS</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="field">
                    <label htmlFor="phone">PHONE NUMBER</label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="+91"
                      value={formData.phone}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="subject">SUBJECT</label>
                    <input
                      id="subject"
                      name="subject"
                      placeholder="Appointment / Enquiry"
                      value={formData.subject}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="message">MESSAGE</label>
                  <textarea
                    id="message"
                    name="message"
                    placeholder="Tell us how we can help..."
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                  ></textarea>
                </div>

                <button className="btn primary" type="submit">
                  Send Message ↗
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer>
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <a className="footer-brand" href="#home">
                Medi<span>Care.</span>
              </a>
              <p>Patient-focused healthcare services, designed to make your care journey simpler.</p>
            </div>
            <div>
              <h4>Quick links</h4>
              <div className="footer-links">
                <a href="#home">Home</a>
                <a href="#about">About us</a>
                <a href="#services">Services</a>
                <a href="#doctors">Doctors</a>
              </div>
            </div>
            <div>
              <h4>Our services</h4>
              <div className="footer-links">
                <a href="#services">Appointments</a>
                <a href="#services">Online pharmacy</a>
                <a href="#services">Doctor community</a>
              </div>
            </div>
            <div>
              <h4>Get in touch</h4>
              <div className="footer-links">
                <a href="#contact">Chennai, India</a>
                <a href="tel:+919876543210">+91 98765 43210</a>
                <a href="mailto:care@medicare.example">Email us</a>
              </div>
            </div>
          </div>
          <div className="copyright">© 2026 MediCare Patient Management System. All rights reserved.</div>
        </div>
      </footer>

      {/* Toast Alert */}
      <div className={`toast ${toastMessage ? 'show' : ''}`} id="toast" role="status">
        {toastMessage}
      </div>
    </div>
  );
}
