import {useState} from 'react';

function Panel({title, children}) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Bar({value}) {
  return (
    <div className="bar" role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}>
      <div style={{width: value + '%'}} />
    </div>
  );
}
const tracks=['Software Engineering / Backend','Cybersecurity & Pentesting','AI & Machine Learning','Cloud & DevOps'];
const skills=[['Go / Python Backend Stack','Docker & Microservices','Distributed System Design','Kafka / Redis Streaming'],['Network Security','Linux','Ethical Hacking','Cryptography'],['Python','Statistics','Machine Learning','Model Deployment'],['Linux','Docker','Cloud Platforms','CI/CD']];
export default function CareerRoadmap({onReward = () => {}} = {}){const [track,setTrack]=useState(0);const [submitted,setSubmitted]=useState(false);const [rsvp,setRsvp]=useState(false);const [portfolio,setPortfolio]=useState('');const [editing,setEditing]=useState(false);return <><div className="eyebrow">Professional Ascension // Pathfinder Matrix v2.4</div><div className="metrics"><span>Market Readiness: 68%</span><span>Target: Summer ’26 Internship</span><span>Alumni Match Rate: 94%</span></div><h1>Career Trajectory & Industry Roadmap</h1><p className="muted">Align your university curriculum, capstones, and open-source contributions with verified regional and international tech industry benchmarks.</p><div className="tabs">{tracks.map((name,i)=><button key={name} className={track===i?'active':''} onClick={()=>setTrack(i)}>{name}</button>)}</div><div className="columns"><div><Panel title="Ascension Path Matrix"><article className="phase"><small>✓ PHASE 01 · VERIFIED // 100%</small><h3>Foundations & Algorithmic Rigor</h3><p>Core Computer Science paradigms, data structures, Big-O and clean refactoring.</p><ul><li>100+ LeetCode / Codeforces Easy-Med</li><li>Git version control & GitHub configuration</li><li>An-Najah ICPC qualification round</li></ul><strong className="gold">+450 XP AWARDED · Syntax Apprentice</strong></article><article className="phase current"><small>PHASE 02 · {submitted?'COMPLETE':'ACTIVE CRUCIBLE • 75%'}</small><h3>Systems, APIs & Production Projects</h3><p>Constructing fault-tolerant client-server backbones and containerized microservices.</p><Bar value={submitted?100:75}/><p>{submitted?'4':'3'} OF 4 COMPLETE</p><ul><li>RESTful API with Docker containerization — READY</li><li>PostgreSQL schema with indexing — READY</li><li>Full-stack collaborative platform — {submitted?'READY':'IN FLIGHT (2/3)'}</li></ul><button disabled={submitted} onClick={()=>{setSubmitted(true);onReward(250)}}>{submitted?'✓ Capstone submitted':'Submit Capstone Demo (+250 XP)'}</button></article><article className="phase"><small>PHASE 03 · CURRENT TARGET</small><h3>Industry Internships & Tech Crucible</h3><p>Regional Tech Hub (Ramallah / Rawabi) or Remote Gulf Corporate</p><p>CV & Portfolio Refinement · Draft v2 Completed</p><p>Mock Meetings: 0 / 4 · Applications: 3 / 15</p><p>ASAL Technologies · Exalt Technologies · Foothill Solutions · Amazon MENA</p></article>{['Senior Capstone & Open Source Lore','Graduate Tech Placement / Vanguard'].map((name,i)=><article className="phase locked" key={name}><small>🔒 PHASE 0{i+4}</small><h3>{name}</h3><p>{i===0?'UNLOCKS Y4':'FINAL CRUCIBLE'}</p></article>)}</Panel></div><div><Panel title="Skill Gap Telemetry"><p className="muted">{tracks[track]} Benchmark</p>{skills[track].map((name,i)=><div className="skill" key={name}><p>{name} <strong>{[85,60,40,20][i]}%</strong></p><Bar value={[85,60,40,20][i]}/></div>)}</Panel><Panel title="Alumni Enterprise Radar"><small className="gold">CAMPUS CRUCIBLE · IN 18 DAYS</small><h3>ASAL Technologies On-Campus Hack Day</h3><p>Live engineering challenge in Building G.</p><button onClick={()=>setRsvp(!rsvp)}>{rsvp?'✓ RSVP recorded (demo)':'RSVP to Recruiter Session'}</button><h3>Top An-Najah Placement Bastions</h3>{['ASAL Tech — 68 Grads','Exalt Tech — 44 Grads','Harri / Progineer — 32 Grads','Souq / Amazon — 19 Grads'].map(x=><p key={x}>{x}</p>)}</Panel><Panel title="Portfolio Holocron"><div className="metrics">34 Commits · 3 Live Deployed · A- Code Hygiene</div><p>{portfolio||'GitHub Webhook Synced (sample)'}</p><button onClick={()=>setEditing(!editing)}>Edit Technical Portfolio Artifacts</button>{editing&&<label>Portfolio notes<input value={portfolio} onChange={e=>setPortfolio(e.target.value)}/></label>}</Panel></div></div></>}
