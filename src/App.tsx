import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { applyThemePreference, readThemePreference, type Theme } from './theme'

type Project = { slug: string; name: string; category: string; description: string; tags: string[]; number: string }
const projects: Project[] = [
  { slug: 'skillbridge', name: 'SkillBridge', number: '01', category: 'Full-stack development · Peer learning', description: 'A collaborative platform where people can share what they know, discover learning partners and exchange skills.', tags: ['TypeScript', 'Express', 'Prisma', 'PostgreSQL'] },
  { slug: 'dpe-insight', name: 'DPE Insight', number: '02', category: 'Data analysis · Public data', description: 'An exploratory study of recorded energy performance certificates in Seine-Saint-Denis, using ADEME open data.', tags: ['Python', 'Pandas', 'Matplotlib', 'ADEME API'] },
  { slug: 'ma-voie-pro', name: 'Ma Voie-PRO', number: '03', category: 'AI · Career guidance', description: 'A questionnaire-led career guidance project combining Tally, n8n automation and the OpenAI API.', tags: ['Tally', 'n8n', 'OpenAI API'] },
  { slug: 'snake-game', name: 'Snake Game', number: '04', category: 'Creative coding · Game development', description: 'A recreation of the classic Snake game, built with Scratch.', tags: ['Scratch', 'Visual programming'] },
]
const nav = [{ label: 'About', href: '/about' }, { label: 'Projects', href: '/projects' }, { label: 'Experience', href: '/experience' }, { label: 'Skills', href: '/skills' }, { label: 'Contact', href: '/contact' }]
const email = 'yahiathiernom@gmail.com'
const linkedin = 'https://www.linkedin.com/in/yahia-thierno-ma%C3%AFga-0b80703b0/'
const xUrl = 'https://x.com/yahiathierst?s=11'
const projectUrl = (slug: string) => `/projects/${slug}`

function Arrow({ diagonal = false }: { diagonal?: boolean }) { return <span aria-hidden="true" className="arrow">{diagonal ? '↗' : '→'}</span> }
function Eyebrow({ children }: { children: React.ReactNode }) { return <div className="eyebrow"><span className="eyebrow-dot" />{children}</div> }
function Button({ href, children, secondary = false, external = false }: { href: string; children: React.ReactNode; secondary?: boolean; external?: boolean }) {
  const className = `button ${secondary ? 'button-secondary' : ''}`
  const content = <>{children}<Arrow diagonal={external || href.startsWith('mailto:')} /></>
  return external ? <a className={className} href={href} target="_blank" rel="noreferrer">{content}</a> : <Link className={className} to={href}>{content}</Link>
}
function MoonIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.7 15.4A8.7 8.7 0 0 1 8.6 3.3 8.8 8.8 0 1 0 20.7 15.4Z"/></svg> }
function SunIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg> }
function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readThemePreference)
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'
  function toggleTheme() {
    applyThemePreference(nextTheme)
    setTheme(nextTheme)
  }
  return <button className="theme-toggle" type="button" aria-label={`Switch to ${nextTheme} mode`} aria-pressed={theme === 'dark'} title={`Switch to ${nextTheme} mode`} onClick={toggleTheme}>
    {theme === 'dark' ? <MoonIcon/> : <SunIcon/>}
  </button>
}
function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const path = location.pathname.replace(/\/$/, '') || '/'
  return <header className="site-header"><div className="nav-wrap">
    <Link className="wordmark" to="/" aria-label="Yahia Thierno Maiga, home">YAHIA THIERNO MAIGA<span>.</span></Link>
    <button className="menu-toggle" type="button" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}><span /><span /></button>
    <nav id="main-navigation" className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Main navigation">
      {nav.map(item => <Link key={item.href} className={path === item.href || (item.href === '/projects' && path.startsWith('/projects')) ? 'active' : ''} to={item.href} onClick={() => setOpen(false)}>{item.label}</Link>)}
    </nav>
    <div className="nav-status"><span className="status-dot" />Available for collaborations</div>
    <ThemeToggle/>
  </div></header>
}
function Footer() {
  return <footer className="site-footer"><div className="footer-top"><div><Link className="wordmark footer-mark" to="/">YAHIA THIERNO MAIGA<span>.</span></Link><p>Data journalist. Web developer. Data analyst.</p></div><a className="footer-email" href={`mailto:${email}`}>{email}<Arrow diagonal /></a></div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} Yahia Thierno Maiga</span><div className="footer-nav"><Link to="/about">About</Link><Link to="/projects">Projects</Link><Link to="/freelance">Freelance</Link><Link to="/contact">Contact</Link></div><div className="social-links"><a href={linkedin} target="_blank" rel="noreferrer">LinkedIn</a><a href={xUrl} target="_blank" rel="noreferrer">X / Twitter</a></div></div>
  </footer>
}
function Layout({ children }: { children: React.ReactNode }) { return <><Navbar/><main>{children}</main><Footer/></> }
function SectionHeading({ index, title, link }: { index: string; title: string; link?: { label: string; href: string } }) {
  return <div className="section-heading"><div className="section-index">{index} <span>—</span></div><h2>{title}</h2>{link && <Link className="text-link" to={link.href}>{link.label}<Arrow/></Link>}</div>
}
function ProjectVisual({ slug, large = false }: { slug: string; large?: boolean }) {
  if (slug === 'skillbridge') return <div role="img" className={`project-visual visual-skillbridge ${large ? 'visual-large' : ''}`} aria-label="SkillBridge system architecture overview">
    <div className="visual-stamp">SKILLBRIDGE / SYSTEM MAP</div><div className="architecture">
      <div className="arch-clients"><span>WEB APP</span><span>MOBILE</span><span>ADMIN</span></div><div className="arch-line" aria-hidden="true">↓ HTTP · JWT · SOCKET.IO ↓</div><div className="arch-api">API <small>EXPRESS · TYPESCRIPT</small></div><div className="arch-line" aria-hidden="true">↓ PRISMA ↓</div><div className="arch-db">POSTGRESQL</div>
    </div><div className="visual-foot"><span>COLLABORATIVE LEARNING</span><span>BACKEND / API</span></div>
  </div>
  if (slug === 'dpe-insight') return <div role="img" className={`project-visual visual-dpe ${large ? 'visual-large' : ''}`} aria-label="DPE Insight project scope marker for Seine-Saint-Denis, department 93"><div className="visual-stamp">FIELD NOTE / 93</div><div className="dpe-map"><span className="map-ring ring-one"/><span className="map-ring ring-two"/><span className="map-ring ring-three"/><b>93</b><small>SEINE-SAINT-DENIS</small></div><div className="visual-foot"><span>ADEME OPEN DATA</span><span>ENERGY LABELS F / G</span></div></div>
  if (slug === 'ma-voie-pro') return <div role="img" className={`project-visual visual-path ${large ? 'visual-large' : ''}`} aria-label="Ma Voie-PRO stated workflow overview"><div className="visual-stamp">GUIDANCE / WORKFLOW</div><div className="flow-steps"><span>TALLY<br/><small>QUESTIONNAIRE</small></span><i>→</i><span>n8n<br/><small>AUTOMATION</small></span><i>→</i><span>OPENAI<br/><small>GUIDANCE</small></span></div><div className="visual-foot"><span>MA VOIE-PRO</span><span>QUESTIONNAIRE IN FRENCH</span></div></div>
  return <div role="img" className={`project-visual visual-snake ${large ? 'visual-large' : ''}`} aria-label="Snake Game project title artwork"><div className="visual-stamp">SCRATCH / GAME STUDY</div><div className="snake-title"><span>/// 04</span><b>SNAKE</b><small>CLASSIC GAME RECREATION</small></div><div className="visual-foot"><span>CREATIVE CODING</span><span>BUILT WITH SCRATCH</span></div></div>
}
function ProjectCard({ project, featured = false }: { project: Project; featured?: boolean }) {
  return <Link to={projectUrl(project.slug)} className={`project-card ${featured ? 'project-card-featured' : ''}`}>
    <ProjectVisual slug={project.slug}/><div className="project-card-copy"><div className="project-card-meta"><span>{project.number} / 04</span><span>{project.category}</span></div><div className="project-card-title"><h3>{project.name}</h3><Arrow diagonal/></div><p>{project.description}</p><div className="tag-row">{project.tags.map(tag => <span className="tag" key={tag}>{tag}</span>)}</div></div>
  </Link>
}
function Home() {
  return <Layout><section className="home-hero container"><div className="hero-copy"><Eyebrow>Paris, France <span className="eyebrow-sep">/</span> Data &amp; technology</Eyebrow><h1>DATA JOURNALIST.<br/>WEB DEVELOPER.<br/><em>DATA ANALYST.</em></h1><p className="hero-lede">I turn data into stories, ideas into digital tools, and complex information into clear visual experiences.</p><p className="hero-context">Currently studying Data &amp; AI at HETIC and working as an apprentice in the Data Visualization team at AFP.</p><div className="hero-actions"><Button href="/projects">Explore my work</Button><Button href="/contact" secondary>Get in touch</Button></div></div><aside className="hero-aside"><div className="aside-top"><span>01 — PROFILE</span><span>PARIS / FR</span></div><div className="signal-graphic" aria-hidden="true"><span className="signal-circle"/><span className="signal-cross signal-cross-h"/><span className="signal-cross signal-cross-v"/><span className="signal-label label-data">DATA</span><span className="signal-label label-code">CODE</span><span className="signal-label label-story">STORY</span><span className="signal-center">YTM</span></div><div className="aside-note"><span className="status-dot"/>Available for collaborations</div><div className="aside-bottom"><span>ANALYSE</span><span>BUILD</span><span>EXPLAIN</span></div></aside></section>
    <section className="about-strip container"><SectionHeading index="01" title="A multidisciplinary approach to data and technology."/><div className="about-strip-body"><p>I combine analytical thinking, software development and visual storytelling to explore data and create useful digital experiences.</p><a className="text-link" href="/about">More about me<Arrow/></a></div></section>
    <section className="experience-preview dark-section"><div className="container experience-inner"><SectionHeading index="02" title="Inside a newsroom."/><div className="experience-line"><div className="experience-year">CURRENT</div><div><h3>Agence France-Presse <span>(AFP)</span></h3><p>Apprentice — Data Visualization Team <i>·</i> Paris, France</p></div><a className="text-link light-link" href="/experience">Experience<Arrow/></a></div><p className="experience-caption">Working within a professional journalism environment connected to data visualization.</p></div></section>
    <section className="projects-section container"><SectionHeading index="03" title="Selected work, built with intent." link={{label:'All projects',href:'/projects'}}/><div className="projects-grid">{projects.map((project, i) => <ProjectCard key={project.slug} project={project} featured={i === 0}/>)}</div></section>
    <section className="skills-preview container"><SectionHeading index="04" title="Different tools. One way of thinking." link={{label:'Explore skills',href:'/skills'}}/><div className="skill-preview-grid">{['Data & analytics','Data visualization','Data journalism & cartography','Web development','Backend development','AI & automation'].map((s,i)=><div className="skill-preview-item" key={s}><span>0{i+1}</span><b>{s}</b><Arrow/></div>)}</div></section>
    <CollaborationCallout/>
  </Layout>
}
function CollaborationCallout() { return <section className="collab-section"><div className="container collab-inner"><Eyebrow>Open to thoughtful collaborations</Eyebrow><h2>Have a project in mind?<br/><em>Let’s build something useful.</em></h2><p>I’m open to collaborations involving data, development, visualization and automation.</p><Button href="/contact">Let’s talk</Button></div></section> }
function PageHero({ label, title, intro }: { label: string; title: string; intro: string }) { return <section className="page-hero container"><Eyebrow>{label}</Eyebrow><h1>{title}</h1><p>{intro}</p></section> }
function About() { return <Layout><PageHero label="About / 01" title="About me" intro="I am a Data & AI student at HETIC with a strong interest in the relationship between data, technology and journalism."/><section className="page-content container about-page"><div className="editorial-lede"><span className="mono-label">THE THREAD</span><p>I enjoy exploring data, building digital tools and designing visual experiences that make complex information easier to understand. My interests combine analytical thinking, software development and visual storytelling.</p></div><div className="about-columns"><article><span className="mono-label">01 / EDUCATION</span><h2>HETIC</h2><h3>Bachelor’s Degree in Data &amp; AI</h3><p>Studying data, artificial intelligence and the technologies used to turn information into practical outcomes.</p></article><article><span className="mono-label">02 / EXPERIENCE</span><h2>Agence France-Presse</h2><h3>Apprentice — Data Visualization Team</h3><p>Based in Paris, working within a journalism environment connected to data visualization.</p></article></div><div className="about-note"><Eyebrow>How I work</Eyebrow><p>I like moving between disciplines: asking a clear question, understanding the data and systems behind it, then building a way for other people to explore the result.</p></div></section><CollaborationCallout/></Layout> }
function ProjectsPage() { return <Layout><PageHero label="Projects / 02" title="Selected projects" intro="Four projects at the intersection of data, technology and making things that help people understand or do something."/><section className="projects-list container"><div className="project-order-note"><span>01—04</span><span>PROJECTS / IN ORDER OF FEATURE</span></div>{projects.map((p,i)=><ProjectCard key={p.slug} project={p} featured={i===0}/>)}</section></Layout> }
function Experience() { return <Layout><PageHero label="Experience / 03" title="Learning in a newsroom." intro="My current apprenticeship brings my studies closer to a professional journalism environment."/><section className="page-content container experience-page"><div className="timeline-entry"><div className="timeline-marker"><span className="status-dot"/><span className="mono-label">CURRENT</span></div><article><span className="mono-label">PARIS, FRANCE</span><h2>Agence France-Presse <small>AFP</small></h2><h3>Apprentice — Data Visualization Team</h3><p>Working within a professional journalism environment connected to data visualization. My studies at HETIC and project work bring together data analysis, development and visual communication.</p><div className="tag-row"><span className="tag">Journalism</span><span className="tag">Data visualization</span><span className="tag">Apprenticeship</span></div></article></div><p className="muted-note">Exact employment dates and specific responsibilities are not included here.</p></section></Layout> }
const skillGroups = [
  { title:'Data & Analytics', description:'Preparing data and exploring what it can responsibly tell us.', items:['Python','Pandas','NumPy','SQL','Data cleaning','Exploratory data analysis','Data processing','Indicator development'] },
  { title:'Data Visualization & BI', description:'Making information easier to explore, compare and communicate.', items:['Power BI','Power Query','DAX','Matplotlib','Excel','Dashboards','Data storytelling'] },
  { title:'Data Journalism & Cartography', description:'Connecting evidence, place and narrative.', items:['Data journalism','Data storytelling','Interactive cartography','QGIS','MapLibre','Geographic data visualization'] },
  { title:'Web Development', description:'Building accessible interfaces and web experiences.', items:['HTML','CSS','JavaScript','React'] },
  { title:'Backend Development', description:'Designing APIs, data models and server-side logic.', items:['Node.js','TypeScript','Express','Flask','REST APIs','Prisma','JWT','PostgreSQL'] },
  { title:'AI & Automation', description:'Connecting tools and models to make useful workflows.', items:['n8n','Tally','OpenAI API'] },
  { title:'Tools & Infrastructure', description:'Working across development, collaboration and storage tools.', items:['Git','GitHub','GitLab','Docker','Docker Compose','Figma','Grist','Amazon S3'] },
]
function Skills() { return <Layout><PageHero label="Skills / 04" title="Tools for asking better questions." intro="A growing toolkit across analysis, visualization, software and automation. The focus is on applying the right method to the problem."/><section className="skill-groups container">{skillGroups.map((group,i)=><article className="skill-group" key={group.title}><div className="skill-group-head"><span className="mono-label">0{i+1} / DISCIPLINE</span><h2>{group.title}</h2><p>{group.description}</p></div><div className="skill-list">{group.items.map((item)=><span key={item}>{item}</span>)}</div></article>)}</section><p className="container muted-note skills-footnote">Amazon S3 is listed as experience with cloud object storage; it is not a claim of broad AWS expertise.</p></Layout> }
const services = [
  ['01','Data analysis','Data cleaning, data preparation, exploratory analysis and indicator development.'],
  ['02','Data visualization','Dashboards, data storytelling and geographic visualization.'],
  ['03','Web development','Responsive interfaces, frontend development and web applications.'],
  ['04','Backend development','REST APIs, database integration and backend architecture.'],
  ['05','AI & automation','n8n workflows, API integrations and AI-powered automation.'],
]
function Freelance() { return <Layout><PageHero label="Freelance / 05" title="Let’s build something useful." intro="I am open to collaborating on projects that combine data, technology and clear communication."/><section className="services container">{services.map(([n,title,desc])=><article className="service-row" key={n}><span className="mono-label">{n}</span><h2>{title}</h2><p>{desc}</p><Arrow/></article>)}</section><CollaborationCallout/></Layout> }
function Contact() {
  return <Layout><PageHero label="Contact / 06" title="Let’s talk." intro="Have a project, an idea or an opportunity? Feel free to get in touch."/><section className="contact-layout container"><div className="contact-details"><span className="mono-label">DIRECT CONTACT</span><a className="contact-email" href={`mailto:${email}`}>{email}<Arrow diagonal/></a><div className="contact-social"><a href={linkedin} target="_blank" rel="noreferrer">LinkedIn <Arrow diagonal/></a><a href={xUrl} target="_blank" rel="noreferrer">X / Twitter <Arrow diagonal/></a></div><p>I’m open to freelance opportunities, independent projects and collaborations.</p></div><form className="contact-form" onSubmit={e=>e.preventDefault()}><span className="mono-label">SEND A MESSAGE</span><label>Name<input name="name" autoComplete="name" required/></label><label>Email<input name="email" type="email" autoComplete="email" required/></label><label>Subject<input name="subject" required/></label><label>Message<textarea name="message" rows={5} required/></label><button className="button form-disabled" type="submit" disabled>Form not configured</button><p className="form-note" role="status">This form is not connected yet. Please use the email link to contact me.</p></form></section></Layout>
}
function SkillBridgeDiagram() { return <div className="case-diagram"><div className="diagram-label">VERIFIED BACKEND ARCHITECTURE</div><div className="diagram-row"><div className="diagram-clients"><span>React web app</span><span>React Native app</span><span>Admin app</span></div><div className="diagram-arrow">HTTP / JWT<br/>Socket.IO</div><div className="diagram-node diagram-node-blue">Express API<small>TypeScript</small></div><div className="diagram-arrow">Prisma ORM</div><div className="diagram-node">PostgreSQL<small>Relational database</small></div></div><p>Clients share an authenticated API; real-time events use Socket.IO on the same HTTP server.</p></div> }
function FlowDiagram({ type }: { type: string }) {
  const steps = type === 'dpe-insight' ? ['ADEME public API','Department 93 extraction','Cleaning (in progress)','Analysis (in progress)'] : ['Tally questionnaire','n8n workflow','OpenAI API','Personalized guidance']
  return <div className="case-diagram"><div className="diagram-label">{type === 'dpe-insight' ? 'REPRODUCIBLE DATA WORKFLOW' : 'WORKFLOW AS DESCRIBED'}</div><div className="workflow-row">{steps.map((step,i)=><div className="workflow-item" key={step}><span>0{i+1}</span><b>{step}</b>{i<steps.length-1&&<i>→</i>}</div>)}</div>{type === 'dpe-insight'&&<p>The project code filters to department 93 and selected fields; raw and processed datasets are kept out of Git.</p>}</div>
}
function ProjectDetail({ slug }: { slug: string }) {
  const project = projects.find(p=>p.slug===slug)!
  const details: Record<string, React.ReactNode> = {
    'skillbridge': <>
      <section className="case-section"><span className="mono-label">01 / OVERVIEW</span><h2>Learning is something we can exchange.</h2><p>SkillBridge is a collaborative peer-to-peer learning platform. People can share the skills they teach, describe what they want to learn, discover compatible partners and arrange sessions. A person can contribute knowledge and keep learning in return.</p></section>
      <section className="case-section"><span className="mono-label">02 / THE IDEA</span><h2>People are both learners and contributors.</h2><p>The platform treats skills as something a community can exchange. A member can present a teaching skill, add learning goals, explore suggestions and request a connection. Once connected, members can communicate and organize learning sessions.</p></section>
      <section className="case-section"><span className="mono-label">03 / VERIFIED PRODUCT CAPABILITIES</span><div className="capability-grid">{[['Profiles & skills','Members can manage profile details, teaching skills and learning goals.'],['Discovery & connections','Authenticated suggestions and connection requests support partner discovery.'],['Learning sessions','The API supports individual and group sessions, acceptance, joining and completion.'],['Communication','Conversations support text and file messages, with Socket.IO events for new messages, notifications and session updates.']].map(([a,b])=><article key={a}><h3>{a}</h3><p>{b}</p></article>)}</div><p className="muted-note">These capabilities are confirmed in the backend routes and data model. The live interface could not be inspected from this session, so no frontend screenshots are presented.</p></section>
      <section className="case-section"><span className="mono-label">04 / SYSTEM ARCHITECTURE</span><h2>One API connects the product surfaces.</h2><SkillBridgeDiagram/></section>
      <section className="case-section"><span className="mono-label">05 / BACKEND ORGANIZATION</span><h2>Business logic stays close to the data model.</h2><p>The backend is organized into Express route modules, controllers, business services and shared middleware. Prisma models users, skills, learning goals, matches, conversations, messages and teaching sessions in PostgreSQL. The HTTP API and Socket.IO server share one Node.js process; Socket.IO connections are authenticated with the existing JWT.</p><div className="tech-grid"><span>Runtime <b>Node.js</b></span><span>Language <b>TypeScript</b></span><span>HTTP <b>Express 5</b></span><span>Data access <b>Prisma 7</b></span><span>Database <b>PostgreSQL</b></span><span>Realtime <b>Socket.IO</b></span><span>Auth <b>JWT + bcrypt</b></span><span>Deployment <b>Docker</b></span></div></section>
      <section className="case-section"><span className="mono-label">06 / CHALLENGES &amp; LESSONS</span><h2>Product behavior crosses several layers.</h2><p>A learning connection spans identity, profiles, match state, conversations and teaching sessions. Keeping those parts in one API while carrying authenticated events through Socket.IO makes the boundaries between client, service and data model part of the product design.</p><p>One engineering lesson is to keep age policy and authorization in the backend rules rather than treating them as interface details. The repository includes age checks and active-account checks for real-time connections.</p></section>
      <section className="case-section"><span className="mono-label">07 / MY CONTRIBUTION</span><h2>Backend development, in collaboration.</h2><p>My contribution included backend development, API design and implementation, database integration, authentication, business logic and technical architecture. SkillBridge was built with a team; this case study describes the backend repository and does not claim sole authorship of the platform.</p><p>Working on a platform for young people also made safe account handling and access control central engineering concerns. The repository includes age verification, account status checks, moderation and privacy-related routes.</p></section>
      <section className="case-section"><span className="mono-label">07 / LINKS</span><div className="case-links"><Button href="https://skillbridge-web.team-jat.workers.dev/" external>Live application</Button><Button href="https://github.com/SkillBridge-Education/skillbridge-backend" external secondary>Backend source code</Button></div></section>
    </>,
    'dpe-insight': <>
      <section className="case-section"><span className="mono-label">01 / OVERVIEW</span><h2>Reading recorded diagnoses with care.</h2><p>DPE Insight is an exploratory data analysis project focused on existing-home energy performance certificates recorded in Seine-Saint-Denis (department 93). It uses ADEME’s public dataset and is scoped around a reproducible workflow for extraction, cleaning, indicators and analysis.</p></section>
      <section className="case-section"><span className="mono-label">02 / RESEARCH QUESTION</span><h2>Where are F and G labels recorded?</h2><p>The project asks how the number and share of recorded F/G energy labels vary across municipalities and housing characteristics. It considers building type, construction period, primary heating energy and the monthly distribution of diagnostics. Questions and hypotheses are documented; findings are not presented before the analysis is complete.</p></section>
      <section className="case-section"><span className="mono-label">03 / DATA & METHOD</span><h2>A traceable route from source to analysis.</h2><FlowDiagram type={slug}/><p>The download script filters records to department code 93, selects documented fields and writes a compressed CSV alongside a timestamped manifest and checksum. In the local checkout, the cleaning, indicator and dashboard modules are empty; the README describes intended anomaly flagging, but no completed cleaning output or dashboard is available to claim.</p></section>
      <section className="case-section"><span className="mono-label">04 / INDICATOR DEFINITION</span><h2>F/G means the energy label, not the GHG label.</h2><div className="formula-card"><span>F/G share</span><b>Usable DPE records labelled F or G ÷ all usable records in the group × 100</b></div><p>The working definition uses the energy performance label. It must not be confused with the greenhouse-gas emissions label.</p></section>
      <section className="case-section"><span className="mono-label">05 / MY CONTRIBUTION</span><h2>Building a reproducible analysis workflow.</h2><p>My contribution includes data extraction, the Python download script, data preparation and cleaning, indicator development, and participation in visualization and cartography.</p><div className="tech-grid"><span>Language <b>Python</b></span><span>Data <b>Pandas</b></span><span>Charts <b>Matplotlib · Seaborn</b></span><span>Source <b>ADEME API</b></span><span>Environment <b>Python 3.11+</b></span></div></section>
      <section className="case-section"><span className="mono-label">06 / LIMITATIONS</span><h2>What the data can—and cannot—say.</h2><ul className="case-list"><li>The analysis describes recorded DPE diagnostics; it does not estimate the entire housing stock.</li><li>One home may have more than one diagnosis, so record counts are not unique-home counts.</li><li>Associations are descriptive and do not establish causality.</li><li>The project does not predict future energy performance.</li></ul><p className="muted-note">In the local checkout, the cleaning, indicator and dashboard modules are empty. No completed dashboard, calculated findings, map or chart is claimed here.</p></section>
      <section className="case-section"><span className="mono-label">07 / LINKS</span><div className="case-links"><Button href="https://github.com/yahiathiernom-star/DPE-Insight" external>View source code</Button><Button href="https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines" external secondary>Explore data source</Button></div></section>
    </>,
    'ma-voie-pro': <>
      <section className="case-section"><span className="mono-label">01 / OVERVIEW</span><h2>Helping people explore possible directions.</h2><p>Ma Voie-PRO is a career guidance project built around a questionnaire about preferences, interests, problem-solving approaches, favorite subjects and professional aspirations. Its intent is to help users consider career paths that may fit their answers.</p></section>
      <section className="case-section"><span className="mono-label">02 / STATED USER JOURNEY</span><h2>From reflection to tailored guidance.</h2><FlowDiagram type={slug}/><p>The workflow above reflects the project description provided for this portfolio. The publicly available questionnaire is in French; the questionnaire interface itself has not been inspected in this session.</p></section>
      <section className="case-section"><span className="mono-label">03 / MY CONTRIBUTION</span><h2>Connecting a questionnaire to an automated workflow.</h2><p>The project uses Tally to collect responses, n8n to process the workflow and the OpenAI API to generate guidance. Implementation details and sample outputs were not available locally to verify.</p><div className="tech-grid"><span>Questionnaire <b>Tally</b></span><span>Automation <b>n8n</b></span><span>AI integration <b>OpenAI API</b></span></div></section>
      <section className="case-section"><span className="mono-label">04 / TRY IT</span><p>The external questionnaire is available in French.</p><Button href="https://tally.so/r/J96XMz" external>Try the questionnaire (French)</Button></section>
    </>,
    'snake-game': <>
      <section className="case-section"><span className="mono-label">01 / OVERVIEW</span><h2>A classic game, made with visual programming.</h2><p>This project recreates the classic Snake game in Scratch. It demonstrates visual programming, game logic and interaction design through a familiar game format.</p></section>
      <section className="case-section"><span className="mono-label">02 / PROJECT NOTES</span><h2>Small rules create a complete loop.</h2><p>The concept is a playable Snake recreation built with Scratch. The Scratch project link and original gameplay screenshots were not provided, so this page does not claim unverified controls, scoring details or a public playable build.</p><div className="snake-note"><span className="mono-label">BUILT WITH</span><strong>Scratch</strong><span className="mono-label">FORMAT</span><strong>Visual programming</strong></div></section>
      <section className="case-section"><span className="mono-label">03 / WHAT I LEARNED</span><h2>Thinking in states and interactions.</h2><p>Recreating a familiar game is a practical way to think about how inputs, rules and feedback fit together. The project keeps the focus on the underlying interaction and visual-programming approach.</p><p className="muted-note">A public play link can be added once the original Scratch project URL is available.</p></section>
    </>
  }
  return <Layout><section className="project-hero container"><Link className="back-link" to="/projects">← All projects</Link><div className="project-hero-grid"><div><Eyebrow>{project.number} / {project.category}</Eyebrow><h1>{project.name}</h1><p>{project.description}</p><div className="tag-row">{project.tags.map(tag=><span key={tag} className="tag">{tag}</span>)}</div></div><ProjectVisual slug={slug} large/></div></section><article className="case-content container">{details[slug]}</article><section className="next-project container"><span className="mono-label">NEXT PROJECT</span><Link to={projectUrl(projects[(projects.findIndex(p=>p.slug===slug)+1)%projects.length].slug)}><span>{projects[(projects.findIndex(p=>p.slug===slug)+1)%projects.length].number}</span><b>{projects[(projects.findIndex(p=>p.slug===slug)+1)%projects.length].name}</b><Arrow diagonal/></Link></section></Layout>
}
function NotFound() { return <Layout><section className="not-found container"><Eyebrow>404 / PAGE NOT FOUND</Eyebrow><h1>Nothing here yet.</h1><p>The page you’re looking for may have moved.</p><Button href="/">Back to homepage</Button></section></Layout> }
function App() {
  const location = useLocation()
  const path = location.pathname.replace(/\/$/, '') || '/'
  const routes: Record<string, React.ReactNode> = {'/':<Home/>,'/about':<About/>,'/projects':<ProjectsPage/>,'/experience':<Experience/>,'/skills':<Skills/>,'/freelance':<Freelance/>,'/contact':<Contact/>}
  const match = path.match(/^\/projects\/(skillbridge|dpe-insight|ma-voie-pro|snake-game)$/)
  const content = match ? <ProjectDetail slug={match[1]}/> : routes[path] ?? <NotFound/>
  useEffect(()=>{
    const titleMap: Record<string, string> = {'/':'Data, stories & technology','/about':'About','/projects':'Projects','/experience':'Experience','/skills':'Skills','/freelance':'Freelance','/contact':'Contact'}
    const descriptionMap: Record<string, string> = {
      '/':'I turn data into stories, ideas into digital tools, and complex information into clear visual experiences.',
      '/about':'Meet Yahia Thierno Maiga, a Data & AI student at HETIC interested in data, technology and journalism.',
      '/projects':'Four selected projects across peer learning, public data analysis, career guidance and creative coding.',
      '/experience':'Yahia Thierno Maiga is an apprentice in the Data Visualization team at Agence France-Presse in Paris.',
      '/skills':'A growing toolkit across data analytics, visualization, journalism, web and backend development, AI and automation.',
      '/freelance':'Collaborate with Yahia Thierno Maiga on data analysis, visualization, web development, backend systems and automation.',
      '/contact':'Get in touch with Yahia Thierno Maiga about a project, collaboration or professional opportunity.',
      '/projects/skillbridge':'A collaborative peer-to-peer learning platform, with a case study of its verified backend architecture and capabilities.',
      '/projects/dpe-insight':'An exploratory analysis workflow for recorded ADEME energy performance certificates in Seine-Saint-Denis.',
      '/projects/ma-voie-pro':'A French career guidance questionnaire project described through its stated Tally, n8n and OpenAI workflow.',
      '/projects/snake-game':'A classic Snake game recreation built with Scratch and visual programming.'
    }
    const projectTitles: Record<string, string> = {'/projects/skillbridge':'SkillBridge','/projects/dpe-insight':'DPE Insight','/projects/ma-voie-pro':'Ma Voie-PRO','/projects/snake-game':'Snake Game'}
    const title = projectTitles[path] || titleMap[path] || 'Page not found'
    const fullTitle = `${title} — Yahia Thierno Maiga`
    const description = descriptionMap[path] || 'Portfolio of Yahia Thierno Maiga — data journalism, analysis, visualization and web development.'
    document.title = fullTitle
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', fullTitle)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
  },[path])
  useEffect(()=>{ window.scrollTo(0,0) },[path])
  return content
}
export default App
