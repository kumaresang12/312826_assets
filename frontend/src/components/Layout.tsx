import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BASE, get_current_user, get_projects, get_chats, create_chat } from '../api-client';
import type { User, Project, Chat } from '../types';
export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  useEffect(() => {
    const loadUser = async () => {
      try {
        const u = await get_current_user();
        setUser(u);
      } catch { /* ignore */ }
    };
    const loadProjects = async () => {
      try {
        const res = await get_projects({ page_size: 3 });
        setProjects(res.items);
      } catch { /* ignore */ }
    };
    const loadChats = async () => {
      try {
        const res = await get_chats({ page_size: 3 });
        setChats(res.items);
      } catch { /* ignore */ }
    };
    loadUser();
    loadProjects();
    loadChats();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch { /* ignore */ }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="logo-rings">
            <div className="logo-ring-outer" />
            <div className="logo-ring-inner" />
          </div>
          <span className="logo-text"><span className="logo-text-bold">RE</span>INVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-btn" aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{width:20,height:20}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
          </button>
          <button className="header-btn" aria-label="Theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{width:20,height:20}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
          </button>
          <button className="header-btn" aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{width:20,height:20}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div style={{display:'flex',gap:0}}>
              <div className="sidebar-nav-icons">
                <button className={`nav-icon-btn${isActive('/dashboard')?' active':''}`} onClick={()=>navigate('/dashboard')}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{width:22,height:22,filter:isActive('/dashboard')?'brightness(0) invert(1)':'none'}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                </button>
                <div className="sidebar-nav-menus">
                  <NavLink to="/dashboard" style={{display:'block'}}>
                    <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{width:22,height:22}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                  </NavLink>
                  <NavLink to="/worklist" style={{display:'block'}}>
                    <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{width:22,height:22}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                  </NavLink>
                  <NavLink to="/marketplace" style={{display:'block'}}>
                    <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{width:22,height:22}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                  </NavLink>
                  <NavLink to="/projects" style={{display:'block'}}>
                    <img src={`${BASE}/icons/layers-three-02.svg`} alt="Projects" style={{width:22,height:22}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                  </NavLink>
                </div>
              </div>
              <div className="sidebar-nav-labels">
                <span className="nav-label">AI Starters</span>
                <span className="nav-label secondary">Dashboard</span>
                <span className="nav-label secondary">Worklist</span>
                <span className="nav-label secondary">Marketplace</span>
                <span className="nav-label secondary">Favorites</span>
              </div>
            </div>
          </div>
          <div style={{marginTop:187}}>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={()=>setProjectsOpen(!projectsOpen)}>
                <span>Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{width:16,height:16,transform:projectsOpen?'rotate(180deg)':'rotate(0deg)'}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
              </button>
              {projectsOpen && (
                <div className="section-items">
                  <button className="section-item" onClick={()=>navigate('/projects')}>
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="" style={{width:14,height:14}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                    <span>Create Project</span>
                  </button>
                  {projects.map(p=>(
                    <button key={p.id} className="section-item" onClick={()=>navigate(`/projects/${p.id}`)}>
                      <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{width:14,height:14}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                      <span>{p.name.length>22?p.name.slice(0,22)+'...':p.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={()=>setChatsOpen(!chatsOpen)}>
                <span>Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{width:16,height:16,transform:chatsOpen?'rotate(0deg)':'rotate(-90deg)'}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
              </button>
              {chatsOpen && (
                <div className="section-items">
                  <button className="section-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" style={{width:14,height:14}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                    <span>Start new chat</span>
                  </button>
                  {chats.map(c=>(
                    <button key={c.id} className="section-item" onClick={()=>navigate(`/chat/${c.id}`)}>
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{width:14,height:14}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                      <span>{c.title.length>22?c.title.slice(0,22)+'...':c.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={()=>setArchivesOpen(!archivesOpen)}>
                <span>Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{width:16,height:16,transform:archivesOpen?'rotate(0deg)':'rotate(-90deg)'}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="avatar-wrapper">
              <div className="avatar">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.name} />
                ) : null}
              </div>
              <span className="status-dot" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}