import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { usePluginData } from "@docusaurus/useGlobalData";
import Layout from "@theme/Layout";
import Head from "@docusaurus/Head";
import HomeTerminal from "../components/HomeTerminal";
import InstallPicker from "../components/InstallPicker";
import styles from "./styles.module.css";

// The segment count comes from the segments plugin, so it cannot drift from the docs.
function buildFeatures(segmentTotal) {
  return [
    {
      title: "Take it anywhere",
      description:
        "Write your prompt once and use it in PowerShell, Bash, Zsh, Fish, Nu and more, on Windows, macOS and Linux.",
      link: { to: "/docs/installation/shell", label: "Set up your shell" },
    },
    {
      title: `${segmentTotal} segments`,
      description:
        "Show Git status, cloud accounts, language versions and system metrics, and shape each one with a template.",
      link: { to: "/docs/segments/overview", label: "Browse segments" },
    },
    {
      title: "Themes to start from",
      description:
        "Pick a theme you like, open it in the studio and change it until it is yours. The preview follows as you type.",
      link: { to: "/docs/themes", label: "Browse themes" },
    },
    {
      title: "Built for speed",
      description:
        "Written in Go. Segments run concurrently and cache what they find, so your prompt keeps up with you.",
      link: { to: "/docs/configuration/streaming", label: "Read about streaming" },
    },
  ];
}

function Feature({ title, description, link }) {
  return (
    <div>
      <h3>{title}</h3>
      <p>{description}</p>
      <Link to={link.to}>{link.label} &rarr;</Link>
    </div>
  );
}

function Home() {
  const { siteConfig } = useDocusaurusContext();
  const { total: segmentTotal } = usePluginData("oh-my-posh-segments");

  const websiteJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    "url": "https://ohmyposh.dev/",
    "name": "Oh My Posh",
    "description": siteConfig.tagline,
  });

  const organizationJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Oh My Posh",
    "url": "https://ohmyposh.dev/",
    "logo": "https://ohmyposh.dev/img/logo.png",
    "description": siteConfig.tagline,
    "sameAs": [
      "https://github.com/JanDeDobbeleer/oh-my-posh",
    ],
  });

  return (
    <Layout title="Home" description={siteConfig.tagline}>
      <Head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: websiteJsonLd}} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: organizationJsonLd}} />
      </Head>
      <main>
        <header className={styles.hero}>
          <div className="container">
            <h1>One config, every shell</h1>
            <p className={styles.subtitle}>
              Oh My Posh is the most customizable and fastest prompt engine for any shell. Free and open source.
            </p>
            <HomeTerminal />
            <InstallPicker />
            <p>
              <Link to="/docs">Get started &rarr;</Link>
              <Link to="/docs/installation/windows">All installation options &rarr;</Link>
            </p>
          </div>
        </header>
        <section className={styles.features}>
          <div className="container">
            <h2>Make it yours</h2>
            <div className={styles.featureGrid}>
              {buildFeatures(segmentTotal).map((feature) => (
                <Feature key={feature.title} {...feature} />
              ))}
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}

export default Home;
