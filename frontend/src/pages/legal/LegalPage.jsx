import React from "react";
import "./LegalPage.css";

const CONTENT = {
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["What we collect", "Your name, email address and the activity you record in GreenCycle.lk: eco actions, plastic footprint entries, forum posts, upcycling ideas and messages you send us."],
      ["Why we collect it", "To run your account, show your dashboard, leaderboard place and badges, and to reply to you. Newsletter emails are sent only if you subscribe."],
      ["Cookies", "We use one sign-in cookie to keep you logged in. Guests' calculator history stays in their own browser."],
      ["Your choices", "You can update your profile, delete your footprint entries and posts, and ask us to remove your account through the Contact Us page."],
    ],
  },
  terms: {
    title: "Terms of Service",
    sections: [
      ["Using GreenCycle.lk", "Use the site to learn about plastic, track your own actions and share helpful content with the community."],
      ["Community content", "Be respectful in the forum and upcycling sections. Posts that others flag may be reviewed and removed by an admin."],
      ["Accuracy", "Footprint scores, recycle centre details and tips are guides. Check with a recycle centre before you visit."],
      ["Accounts", "Keep your password private. Admins may disable accounts that misuse the site."],
    ],
  },
};

export default function LegalPage({ kind }) {
  const page = CONTENT[kind] || CONTENT.privacy;
  return (
    <div className="legal-page">
      <h1>{page.title}</h1>
      {page.sections.map(([h, p]) => (
        <section key={h}>
          <h2>{h}</h2>
          <p>{p}</p>
        </section>
      ))}
    </div>
  );
}
