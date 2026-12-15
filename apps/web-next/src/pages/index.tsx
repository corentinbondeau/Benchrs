import React from "react";
import Head from "next/head";

export default function Home() {
  return (
    <>
      <Head>
        <title>Benchrs — Team Management Platform</title>
        <meta name="description" content="Manage your football team with Benchrs" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "2rem" }}>
        <h1>⚽ Benchrs v2.0</h1>
        <p>Team management platform for football coaches</p>

        <section style={{ marginTop: "3rem" }}>
          <h2>Platforms</h2>
          <ul>
            <li>🌐 Web (React Native Web)</li>
            <li>📱 iOS (Expo)</li>
            <li>🤖 Android (Expo)</li>
          </ul>
        </section>

        <section style={{ marginTop: "2rem" }}>
          <h2>Features</h2>
          <ul>
            <li>Team roster management</li>
            <li>Match statistics & analytics</li>
            <li>Training session planning</li>
            <li>Tactical formation builder</li>
            <li>Team communication (chat)</li>
            <li>Offline-first synchronization</li>
          </ul>
        </section>

        <section style={{ marginTop: "2rem" }}>
          <h2>Quick Start</h2>
          <p>
            For the full application, use the mobile (iOS/Android via Expo) or
            web (React Native Web) versions.
          </p>
          <p>
            This Next.js app is an optional admin dashboard for the CLUB mode.
          </p>
        </section>

        <footer style={{ marginTop: "3rem", textAlign: "center", color: "#666" }}>
          <p>Benchrs v1.0.0-rc.1 • Built with React, Next.js, and TypeScript</p>
        </footer>
      </main>
    </>
  );
}
