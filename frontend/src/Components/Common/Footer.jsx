// Site footer: newsletter sign-up, quick links, legal links and contact details
import React, { useState } from "react";
import "./Footer.css";
import { Link } from "react-router-dom";
import { FiPhone, FiMail } from "react-icons/fi";

function Footer() {
  const currentYear = new Date().getFullYear();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState(null);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setStatus(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setStatus({ ok: data.success, text: data.message });
      if (data.success) setEmail("");
    } catch (err) {
      setStatus({ ok: false, text: "Could not subscribe right now. Please try again." });
    }
  };

  return (
    <footer className="app-footer">
      <div className="footer-newsletter">
        <div>
          <h3>Stay in the loop</h3>
          <p>Get updates on recycling drives, new centres and plastic-free tips.</p>
        </div>
        <form onSubmit={handleSubscribe} className="footer-newsletter-form">
          <input
            type="email"
            required
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Email address"
          />
          <button type="submit">Subscribe</button>
        </form>
        {status && (
          <p className={status.ok ? "footer-status ok" : "footer-status error"}>{status.text}</p>
        )}
      </div>

      <div className="footer-content">
        <div className="footer-section brand-info">
          <h3>♻️ GreenCycle.lk</h3>
          <p>Your partner in plastic waste solutions.</p>
          <p>&copy; {currentYear} GreenCycle.lk. All rights reserved.</p>
        </div>

        <div className="footer-section footer-links">
          <h4>Learn</h4>
          <ul>
            <li><Link to="/awareness-hub">Knowledge Hub</Link></li>
            <li><Link to="/plastic-info">PlastiBot</Link></li>
            <li><Link to="/products">Plastic Products</Link></li>
            <li><Link to="/plasticFootprintCalculator">Footprint Calculator</Link></li>
          </ul>
        </div>

        <div className="footer-section footer-links">
          <h4>Act</h4>
          <ul>
            <li><Link to="/recycle-centers">Recycle Centres</Link></li>
            <li><Link to="/recycling-directory">Recycling &amp; Upcycling</Link></li>
            <li><Link to="/recycling-map">Recycling Map</Link></li>
            <li><Link to="/community-forum">Community Forum</Link></li>
          </ul>
        </div>

        <div className="footer-section legal-links">
          <h4>Company</h4>
          <ul>
            <li><Link to="/about-us">About Us</Link></li>
            <li><Link to="/contact-us">Contact Us</Link></li>
            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
            <li><Link to="/terms-of-service">Terms of Service</Link></li>
          </ul>
        </div>

        <div className="footer-section contact-info">
          <h4>Contact</h4>
          <p><FiPhone /> <a href="tel:+94112222292">(+94) 11 222 22 92</a></p>
          <p><FiPhone /> <a href="tel:+94778753792">(+94) 77 875 37 92</a></p>
          <p><FiMail /> <a href="mailto:support.green.cycle.lk@gmail.com">support.green.cycle.lk@gmail.com</a></p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
