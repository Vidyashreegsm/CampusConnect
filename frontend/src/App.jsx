import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, Bell, BookOpen, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, Compass, Filter, GraduationCap, Heart, MapPin, Plus, Search, Send, Sparkles, Users, X } from "lucide-react";

const API = "http://127.0.0.1:8000/api";
const categories = ["All","Technology","Workshop","Cultural","Career"];
const postKinds = ["All","Lost","Found"];
const fmtDate = d => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
async function request(path, options={}) {
  const res = await fetch(`${API}${path}`, {headers:{"Content-Type":"application/json"},...options});
  const data = await res.json().catch(()=>({detail:"Unexpected server response"}));
  if(!res.ok) throw new Error(data.detail || "Request failed");
  return data;
}
export default function App(){
  const [tab,setTab]=useState("Events"),[events,setEvents]=useState([]),[posts,setPosts]=useState([]),[stats,setStats]=useState({}),[search,setSearch]=useState(""),[category,setCategory]=useState("All"),[kind,setKind]=useState("All"),[loading,setLoading]=useState(true),[modal,setModal]=useState(""),[selected,setSelected]=useState(null),[toast,setToast]=useState(""),[error,setError]=useState("");
  const [reg,setReg]=useState({student_name:"",email:""});
  const [post,setPost]=useState({title:"",kind:"Lost",category:"Accessories",location:"",description:"",contact:""});
  const [theme,setTheme]=useState("light");
  const [formBusy,setFormBusy]=useState(false);
  async function load(){
    setLoading(true);setError("");
    try{const [e,p,s]=await Promise.all([request(`/events?category=${encodeURIComponent(category)}&search=${encodeURIComponent(search)}`),request(`/posts?kind=${kind}&search=${encodeURIComponent(search)}`),request("/dashboard")]);setEvents(e);setPosts(p);setStats(s);}
    catch(e){setError(e.message+" — make sure the backend is running on port 8000.");}
    finally{setLoading(false);}
  }
  useEffect(()=>{const t=setTimeout(load,220);return()=>clearTimeout(t)},[category,kind,search]);
  function notify(msg){setToast(msg);setTimeout(()=>setToast(""),2800);}
  async function submitRegistration(e){e.preventDefault();setFormBusy(true);try{await request(`/events/${selected.id}/register`,{method:"POST",body:JSON.stringify(reg)});setModal("");setReg({student_name:"",email:""});notify("You're registered! See you there.");load();}catch(e){notify(e.message)}finally{setFormBusy(false)}}
  async function submitPost(e){e.preventDefault();setFormBusy(true);try{await request("/posts",{method:"POST",body:JSON.stringify(post)});setModal("");setPost({title:"",kind:"Lost",category:"Accessories",location:"",description:"",contact:""});notify("Community post published.");load();}catch(e){notify(e.message)}finally{setFormBusy(false)}}
  async function resolve(id){try{await request(`/posts/${id}/resolve`,{method:"PATCH"});notify("Marked as resolved.");load();}catch(e){notify(e.message)}}
  const upcoming=useMemo(()=>events.slice(0,3),[events]);
  return <div className={`app ${theme}`}>
    <aside className="sidebar">
      <div className="logo"><div className="logo-icon"><GraduationCap size={22}/></div><div>campus<span>connect</span><small>STUDENT COMMUNITY</small></div></div>
      <div className="side-label">WORKSPACE</div>
      {["Events","Lost & Found"].map((v,i)=><button key={v} className={`nav ${tab===v?"active":""}`} onClick={()=>setTab(v)}>{i===0?<CalendarDays size={18}/>:<Compass size={18}/>} {v}<ArrowRight className="nav-arrow" size={15}/></button>)}
      <div className="side-label community-label">YOUR CAMPUS</div>
      <div className="campus-card"><div className="campus-avatar">V</div><div><b>VIT Campus</b><small>Student portal</small></div><ChevronDown size={15}/></div>
      <div className="sidebar-bottom"><div className="help-icon"><CircleHelp size={17}/></div><div><b>Need a hand?</b><small>Connect with your community.</small></div></div>
    </aside>
    <main className="main">
      <header className="top"><div className="breadcrumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><button className="theme-toggle" onClick={()=>setTheme(theme==="light"?"dark":"light")}>{theme==="light"?"☾":"☀"} <span>{theme==="light"?"Dark mode":"Light mode"}</span></button><button className="bell"><Bell size={18}/><i/></button><div className="avatar">VS</div></div></header>
      <section className="welcome"><div><div className="date-label"><Sparkles size={14}/> YOUR CAMPUS, ONE PLACE</div><h1>Make campus life <em>happen.</em></h1><p>Discover events, meet people, and help your campus community thrive.</p></div><button className="primary" onClick={()=>{setPost(p=>({...p,kind:"Lost"}));setModal("post")}}><Plus size={17}/> Create a post</button></section>
      <section className="stats">
        <Stat icon={<CalendarDays/>} label="ACTIVE EVENTS" value={stats.events??"—"} tone="blue" foot="On your campus"/>
        <Stat icon={<Users/>} label="EVENT SIGN-UPS" value={stats.registrations??"—"} tone="purple" foot="Student registrations"/>
        <Stat icon={<Heart/>} label="OPEN COMMUNITY POSTS" value={stats.open_posts??"—"} tone="orange" foot="Lost & found items"/>
        <Stat icon={<Activity/>} label="COMMUNITY POSTS" value={stats.community_posts??"—"} tone="green" foot="Shared by students"/>
      </section>
      <div className="content-head"><div><h2>{tab==="Events"?"Explore events":"Lost & found"}</h2><p>{tab==="Events"?"Find your next campus experience.":"Help reunite people with their missing belongings."}</p></div><div className="head-actions"><div className="search"><Search size={16}/><input placeholder="Search campus..." value={search} onChange={e=>setSearch(e.target.value)}/><kbd>⌘ K</kbd></div>{tab==="Events"?<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(x=><option>{x}</option>)}</select>:<select value={kind} onChange={e=>setKind(e.target.value)}>{postKinds.map(x=><option>{x}</option>)}</select>}</div></div>
      {error&&<div className="error"><b>Can't connect to CampusConnect API.</b><br/>{error}</div>}
      {loading?<div className="loading">Loading campus updates…</div>:tab==="Events"?<div className="event-grid">{events.map(ev=><article className="event-card" key={ev.id}><div className={`event-art art-${ev.category.toLowerCase()}`}><span>{ev.category}</span><div className="art-symbol">{ev.category==="Technology"?"⌘":ev.category==="Cultural"?"♫":ev.category==="Career"?"↗":"✳"}</div><div className="date-tile"><b>{new Date(ev.date+"T00:00:00").getDate()}</b><small>{new Date(ev.date+"T00:00:00").toLocaleDateString("en-US",{month:"short"}).toUpperCase()}</small></div></div><div className="event-body"><div className="organizer">HOSTED BY {ev.organizer.toUpperCase()}</div><h3>{ev.title}</h3><p>{ev.description}</p><div className="event-meta"><span><Clock3 size={14}/>{ev.time}</span><span><MapPin size={14}/>{ev.venue}</span></div><div className="event-bottom"><small><Users size={14}/>{ev.registered} / {ev.capacity} joined</small><button onClick={()=>{setSelected(ev);setModal("register")}}>Register <ArrowRight size={14}/></button></div></div></article>)}</div>:<div className="posts-grid">{posts.map(item=><article className="post-card" key={item.id}><div className="post-top"><span className={`kind ${item.kind.toLowerCase()}`}>{item.kind}</span><span className={`status ${item.status.toLowerCase()}`}>{item.status}</span></div><div className="post-emoji">{item.category==="Electronics"?"⌁":item.category==="Books & Notes"?"▤":"◈"}</div><h3>{item.title}</h3><p>{item.description}</p><div className="post-meta"><span><MapPin size={14}/>{item.location}</span><span>{item.category}</span></div><div className="post-bottom"><a href={`mailto:${item.contact}`}><Send size={14}/> Contact owner</a>{item.status==="Open"&&<button onClick={()=>resolve(item.id)}><Check size={14}/> Resolve</button>}</div></article>)}</div>}
      {!loading&&!error&&((tab==="Events"&&!events.length)||(tab!=="Events"&&!posts.length))&&<div className="empty"><Search size={25}/><b>No results found</b><span>Try another search or filter.</span></div>}
      <section className="bottom-banner"><div className="banner-icon"><BookOpen size={20}/></div><div><b>Small actions build a stronger campus.</b><p>Share an event or help someone find what they've lost.</p></div><button onClick={()=>setModal("post")}>Share with campus <ArrowRight size={15}/></button></section>
      <footer>© 2026 CAMPUSCONNECT <span>MADE FOR STUDENT COMMUNITIES</span></footer>
    </main>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal("")}}><div className="modal"><button className="close" onClick={()=>setModal("")}><X size={18}/></button>{modal==="register"?<><div className="modal-kicker">SAVE YOUR SPOT</div><h2>Join the event</h2><p className="modal-sub">{selected?.title} · {selected&&fmtDate(selected.date)}</p><form onSubmit={submitRegistration}><label>Your name<input required minLength="2" value={reg.student_name} onChange={e=>setReg({...reg,student_name:e.target.value})} placeholder="e.g. Aanya Sharma"/></label><label>College email<input required type="email" value={reg.email} onChange={e=>setReg({...reg,email:e.target.value})} placeholder="you@college.edu"/></label><button className="primary full" disabled={formBusy}>{formBusy?"Registering…":"Confirm registration"} <ArrowRight size={16}/></button></form></>:<><div className="modal-kicker">CAMPUS COMMUNITY</div><h2>Create a post</h2><p className="modal-sub">Share a lost item or something you've found.</p><form onSubmit={submitPost}><div className="form-row"><label>Post type<select value={post.kind} onChange={e=>setPost({...post,kind:e.target.value})}><option>Lost</option><option>Found</option></select></label><label>Category<select value={post.category} onChange={e=>setPost({...post,category:e.target.value})}>{["Accessories","Electronics","Books & Notes","Clothing","Other"].map(x=><option>{x}</option>)}</select></label></div><label>Item title<input required minLength="3" value={post.title} onChange={e=>setPost({...post,title:e.target.value})} placeholder="What are you looking for?"/></label><label>Last seen / found at<input required value={post.location} onChange={e=>setPost({...post,location:e.target.value})} placeholder="Building, floor or area"/></label><label>Description<textarea required minLength="5" value={post.description} onChange={e=>setPost({...post,description:e.target.value})} placeholder="Add helpful details…"/></label><label>Contact email<input required type="email" value={post.contact} onChange={e=>setPost({...post,contact:e.target.value})} placeholder="you@college.edu"/></label><button className="primary full" disabled={formBusy}>{formBusy?"Publishing…":"Publish post"} <Send size={15}/></button></form></>}</div></div>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}
function Stat({icon,label,value,tone,foot}){return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-copy"><small>{label}</small><strong>{value}</strong><span>{foot}</span></div></div>}
