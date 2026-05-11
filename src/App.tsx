import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  limit, 
  addDoc, 
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  MessageSquare, 
  Globe, 
  PhoneCall, 
  RefreshCw, 
  Clock, 
  Send,
  LogIn,
  LogOut,
  Plus,
  CheckCircle2,
  Smartphone,
  BookOpen,
  ChevronRight,
  Menu,
  X,
  Search,
  Wrench,
  Lock,
  Twitter,
  Linkedin,
  Share2
} from 'lucide-react';
import { db, auth, signIn, logOut } from './lib/firebase';
import { TempNumber, SMSMessage, BlogPost } from './types';

// Helper for country flags
const getFlagUrl = (code: string) => `https://flagsapi.com/${code.toUpperCase()}/flat/64.png`;

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [numbers, setNumbers] = useState<TempNumber[]>([]);
  const [selectedNumber, setSelectedNumber] = useState<TempNumber | null>(null);
  const [messages, setMessages] = useState<SMSMessage[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [view, setView] = useState<'blog' | 'tools'>('blog');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth state
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
  }, []);

  // Fetch blog posts
  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('publishedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const p = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BlogPost));
      setPosts(p);
      
      // Seed if empty
      if (p.length === 0 && !loading) {
        seedInitialPosts();
      }
    });
    return () => unsubscribe();
  }, [loading]);

  // Fetch numbers
  useEffect(() => {
    const q = query(collection(db, 'numbers'), where('status', '==', 'active'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const nums = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TempNumber));
      setNumbers(nums);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Fetch messages for selected number
  useEffect(() => {
    if (!selectedNumber) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'messages'), 
      where('numberId', '==', selectedNumber.id),
      orderBy('receivedAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SMSMessage));
      setMessages(msgs);
    }, (error) => {
      console.error("Error fetching messages:", error);
    });
    return () => unsubscribe();
  }, [selectedNumber]);

  const seedInitialPosts = async () => {
    const demoPosts = [
      {
        title: "The Future of Digital Privacy in 2026",
        content: "In an era of increasing surveillance, protecting your digital identity has never been more important. This article explores the latest trends in encryption and anonymous communication.",
        author: "Alex Rivera",
        publishedAt: serverTimestamp(),
        category: "Security",
        imageUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=1000"
      },
      {
        title: "Why You Should Use Temporary Numbers for 2FA",
        content: "Avoid exposing your personal phone number to every service you sign up for. Temporary numbers provide an essential layer of abstraction and safety.",
        author: "Sarah Chen",
        publishedAt: serverTimestamp(),
        category: "Privacy Tools",
        imageUrl: "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=1000"
      },
      {
        title: "Mastering Anonymity Online",
        content: "A comprehensive guide to staying anonymous on the modern web, from VPNs to privacy-focused browsers and everything in between.",
        author: "Devin Smith",
        publishedAt: serverTimestamp(),
        category: "Guide",
        imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1000"
      }
    ];

    for (const post of demoPosts) {
      const q = query(collection(db, 'posts'), where('title', '==', post.title));
      const snap = await getDocs(q);
      if (snap.empty) {
        try { await addDoc(collection(db, 'posts'), post); } catch (e) { console.error("Post seed failed", e); }
      }
    }
  };

  const simulateIncomingSMS = async () => {
    if (!selectedNumber || !user) return;
    setIsSimulating(true);
    try {
      await addDoc(collection(db, 'messages'), {
        numberId: selectedNumber.id,
        from: `+${Math.floor(Math.random() * 90000000000 + 10000000000)}`,
        text: `Your verification code for CLOSSY is: ${Math.floor(100000 + Math.random() * 900000)}`,
        receivedAt: serverTimestamp()
      });
    } catch (error) {
       console.error(error);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleSeedAction = async () => {
    if (!user) return;
    const demoNumbers = [
      { phoneNumber: '+1 415 555 0101', country: 'United States', countryCode: 'US', status: 'active', createdAt: serverTimestamp() },
      { phoneNumber: '+44 20 7946 0123', country: 'United Kingdom', countryCode: 'GB', status: 'active', createdAt: serverTimestamp() },
      { phoneNumber: '+49 1522 9876543', country: 'Germany', countryCode: 'DE', status: 'active', createdAt: serverTimestamp() },
    ];

    for (const num of demoNumbers) {
      const q = query(collection(db, 'numbers'), where('phoneNumber', '==', num.phoneNumber));
      const snap = await getDocs(q);
      if (snap.empty) {
        try { await addDoc(collection(db, 'numbers'), num); } catch (e) { alert("Permission Denied: Admin role required."); return; }
      }
    }
    alert("Demo numbers added successfully!");
  };

  const handleShare = (platform: 'twitter' | 'linkedin', post: BlogPost) => {
    const url = window.location.href;
    const text = encodeURIComponent(`${post.title} | ${post.author} on CLOSSY BLOG`);
    
    let shareUrl = '';
    if (platform === 'twitter') {
      shareUrl = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}`;
    } else if (platform === 'linkedin') {
      shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const isAdmin = user?.email === 'johnlincolnray@gmail.com';

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#1a1a1a] font-sans selection:bg-black selection:text-white">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 w-full bg-white/70 backdrop-blur-xl border-b border-black/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => { setView('blog'); setSelectedNumber(null); setSelectedPost(null); }}
          >
            <div className="w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95 duration-300 shadow-xl shadow-black/10">
              <span className="text-xl font-black italic">C</span>
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase">
              Clossy <span className="font-light opacity-50 underline decoration-1 underline-offset-4">Blog</span>
            </span>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-10 font-bold text-sm uppercase tracking-widest text-[#666]">
            <button 
              onClick={() => { setView('blog'); setSelectedNumber(null); setSelectedPost(null); }}
              className={`hover:text-black transition-colors ${view === 'blog' ? 'text-black' : ''}`}
            >
              Latest Posts
            </button>
            <button 
              onClick={() => { setView('tools'); setSelectedNumber(null); }}
              className={`flex items-center gap-2 hover:text-black transition-colors ${view === 'tools' ? 'text-black' : ''}`}
            >
              <Lock size={14} /> Privacy Toolbox
            </button>
            <div className="h-6 w-[1px] bg-black/10 mx-2" />
            {user ? (
               <div className="flex items-center gap-6">
                <span className="text-[10px] bg-black/5 px-2 py-1 rounded text-black/40">{user.email}</span>
                <button onClick={logOut} className="hover:text-red-500 transition-colors uppercase"><LogOut size={18} /></button>
               </div>
            ) : (
              <button 
                onClick={signIn}
                className="px-6 py-2.5 bg-black text-white rounded-full hover:bg-zinc-800 transition-all shadow-lg shadow-black/10 flex items-center gap-2"
              >
                Join Club
              </button>
            )}
          </div>

          <button className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 top-20 z-40 bg-white p-6 md:hidden"
          >
            <div className="flex flex-col gap-6 text-xl font-bold uppercase tracking-widest">
              <button 
                onClick={() => { setView('blog'); setSelectedNumber(null); setSelectedPost(null); setMobileMenuOpen(false); }}
                className="flex items-center justify-between"
              >
                Latest Posts <ChevronRight size={20} />
              </button>
              <button 
                onClick={() => { setView('tools'); setSelectedNumber(null); setMobileMenuOpen(false); }}
                className="flex items-center justify-between"
              >
                Privacy Toolbox <ChevronRight size={20} />
              </button>
              <div className="pt-6 border-t border-black/5">
                {user ? (
                   <button onClick={logOut} className="text-red-500">Sign Out</button>
                ) : (
                  <button onClick={signIn} className="w-full py-4 bg-black text-white rounded-2xl">Join Club</button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {view === 'blog' ? (
            !selectedPost ? (
              <motion.div 
                key="blog-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-20"
              >
              {/* Featured Header */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                <div className="space-y-8">
                  <div className="inline-block px-3 py-1 bg-black text-white text-[10px] font-black uppercase tracking-widest rounded-sm">
                    New Era of Privacy
                  </div>
                  <h1 className="text-6xl sm:text-8xl font-black leading-[0.9] tracking-tighter uppercase">
                    Digital <br /> <span className="text-[#6d6d6d] italic font-light">Sanctuary</span>
                  </h1>
                  <p className="text-xl text-[#666] max-w-md leading-relaxed border-l-2 border-black/10 pl-6">
                    A boutique space for those who value anonymity and digital refinement. Curated insights on modern security.
                  </p>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => setView('tools')}
                      className="px-8 py-4 bg-black text-white rounded-full font-bold flex items-center gap-2 hover:bg-zinc-800 transition-all"
                    >
                      Explore Toolbox <RefreshCw size={18} />
                    </button>
                    <div className="flex items-center -space-x-4">
                       {[1,2,3].map(i => (
                         <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-zinc-200" />
                       ))}
                       <span className="pl-6 text-xs font-bold text-[#666] uppercase tracking-tighter">5k+ Members</span>
                    </div>
                  </div>
                </div>
                <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden shadow-2xl shadow-black/20">
                  <img 
                    src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1200" 
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                    alt="Cyber Security"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-8 left-8 right-8 text-white">
                    <p className="text-xs font-bold uppercase tracking-widest mb-2 opacity-80">Featured Insight</p>
                    <h3 className="text-3xl font-black uppercase tracking-tight leading-none mb-4">The Anonymity Manifesto</h3>
                    <div className="flex items-center gap-4 text-xs font-bold">
                       <span className="flex items-center gap-1"><Clock size={14} /> 12 MIN READ</span>
                       <span className="opacity-50">/</span>
                       <span>BY ALEX RIVERA</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Feed */}
              <div className="space-y-12">
                <div className="flex items-end justify-between border-b-2 border-black/5 pb-8">
                  <h2 className="text-4xl font-black uppercase tracking-tighter">The Journal</h2>
                  <div className="flex gap-4">
                    <button className="w-12 h-12 rounded-full bg-white border border-black/5 flex items-center justify-center hover:bg-black hover:text-white transition-all"><Search size={20}/></button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                  {posts.map((post, idx) => (
                    <motion.article 
                      key={post.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.1 }}
                      onClick={() => setSelectedPost(post)}
                      className="group cursor-pointer"
                    >
                      <div className="aspect-video rounded-3xl overflow-hidden mb-6 bg-zinc-100">
                        <img 
                          src={post.imageUrl || 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=600'} 
                          className="w-full h-full object-cover grayscale transition-all duration-500 group-hover:grayscale-0 group-hover:scale-105"
                          alt={post.title}
                        />
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#666] border border-black/10 px-2 py-0.5 rounded-sm">
                            {post.category || 'Opinion'}
                          </span>
                          <span className="text-[10px] font-bold text-black/20 italic">
                            {post.publishedAt?.toDate().toLocaleDateString() || 'Recently'}
                          </span>
                        </div>
                        <h3 className="text-2xl font-black uppercase tracking-tight leading-none group-hover:underline underline-offset-4 decoration-2">
                          {post.title}
                        </h3>
                        <p className="text-sm text-[#666] line-clamp-3 font-medium leading-relaxed">
                          {post.content}
                        </p>
                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
                            Read More <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                          </div>
                          
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                             <button 
                               onClick={(e) => { e.stopPropagation(); handleShare('twitter', post); }}
                               className="p-2 hover:bg-black hover:text-white rounded-full border border-black/5 transition-all"
                               title="Share on Twitter"
                             >
                               <Twitter size={14} />
                             </button>
                             <button 
                               onClick={(e) => { e.stopPropagation(); handleShare('linkedin', post); }}
                               className="p-2 hover:bg-black hover:text-white rounded-full border border-black/5 transition-all"
                               title="Share on LinkedIn"
                             >
                               <Linkedin size={14} />
                             </button>
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>

              {/* Newsletter */}
              <div className="bg-black rounded-[3rem] p-12 lg:p-24 text-center text-white space-y-8">
                 <h2 className="text-5xl lg:text-7xl font-black uppercase leading-[0.8] tracking-tighter">
                   Join the <br /> <span className="italic font-light opacity-50 underline decoration-1 underline-offset-8">Shadow Club</span>
                 </h2>
                 <p className="text-lg opacity-40 max-w-sm mx-auto font-medium">Get curated privacy tools and insights delivered directly to your vault every Sunday.</p>
                 <div className="max-w-md mx-auto flex flex-col sm:flex-row gap-4">
                    <input 
                      type="email" 
                      placeholder="YOUR@VAULT.COM" 
                      className="flex-1 bg-white/10 px-6 py-4 rounded-full border-none focus:ring-2 ring-white/20 uppercase text-xs font-bold tracking-widest placeholder:opacity-20"
                    />
                    <button className="px-8 py-4 bg-white text-black rounded-full font-black uppercase tracking-widest hover:bg-zinc-200 transition-all text-xs">
                       Subscribe
                    </button>
                 </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="post-detail"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-12"
            >
              <button 
                onClick={() => setSelectedPost(null)}
                className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#666] hover:text-black transition-colors"
              >
                <ChevronRight size={18} className="rotate-180 mb-0.5" /> Back to Journal
              </button>

              <div className="space-y-8">
                <div className="flex items-center gap-4 text-xs font-black uppercase tracking-widest">
                  <span className="text-blue-600">{selectedPost.category}</span>
                  <span className="opacity-20">/</span>
                  <span className="opacity-40">{selectedPost.publishedAt?.toDate().toLocaleDateString()}</span>
                </div>
                <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter leading-[0.9]">
                  {selectedPost.title}
                </h1>
                <div className="flex items-center gap-4 pt-4">
                  <div className="w-12 h-12 rounded-full bg-zinc-200" />
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest leading-none mb-1">{selectedPost.author}</p>
                    <p className="text-[10px] font-bold text-black/30 uppercase">Senior Privacy Strategist</p>
                  </div>
                </div>
              </div>

              <div className="aspect-[16/9] rounded-[2rem] overflow-hidden bg-zinc-100 shadow-2xl shadow-black/10">
                <img 
                  src={selectedPost.imageUrl} 
                  className="w-full h-full object-cover"
                  alt={selectedPost.title}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-12 pt-12">
                 <div className="md:col-span-1 border-r border-black/5 pr-8 space-y-8">
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest opacity-30">Share Insight</h4>
                      <div className="flex flex-col gap-3">
                         <button 
                           onClick={() => handleShare('twitter', selectedPost)}
                           className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest hover:text-blue-400 transition-colors"
                         >
                           <Twitter size={14} /> Twitter
                         </button>
                         <button 
                           onClick={() => handleShare('linkedin', selectedPost)}
                           className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest hover:text-blue-700 transition-colors"
                         >
                           <Linkedin size={14} /> LinkedIn
                         </button>
                         <button className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest hover:text-zinc-600 transition-colors">
                           <Share2 size={14} /> Copy Link
                         </button>
                      </div>
                    </div>
                 </div>
                 <div className="md:col-span-3">
                    <div className="prose prose-zinc prose-lg max-w-none text-[#333] font-medium leading-relaxed space-y-6">
                      <p className="text-2xl font-bold leading-snug tracking-tight text-black first-letter:text-7xl first-letter:font-black first-letter:mr-3 first-letter:float-left first-letter:leading-[0.8] first-letter:pt-2">
                         {selectedPost.content.substring(0, 150)}...
                      </p>
                      <p>{selectedPost.content}</p>
                      <p>In the rapidly evolving digital landscape of 2026, the concept of a 'private life' has become a luxury. At CLOSSY, we believe that privacy is not just a right, but an essential component of human dignity. Our research indicates that the average person is tracked by over 400 unique data points every hour. This granular surveillance creates a digital shadow that can be weaponized against your freedom of choice and autonomous thought.</p>
                      <div className="p-8 bg-[#f5f5f5] rounded-3xl border border-black/5 italic font-bold text-xl text-black/40">
                         "The only way to guarantee neutrality is to become invisible to the machine."
                      </div>
                      <p>We recommend a layered approach to your digital security. Start with your communications—use encrypted lines, ephemeral numbers, and non-KYC tools. Next, audit your physical footprint. Your devices are silent witnesses to your every movement. Refinement in privacy requires a shift in mindset: from convenience to consciousness.</p>
                    </div>
                 </div>
              </div>

              {/* Related Posts Section */}
              <div className="pt-24 space-y-12">
                <div className="flex items-end justify-between border-b-2 border-black/5 pb-8">
                  <h3 className="text-3xl font-black uppercase tracking-tighter">Related <span className="font-light italic">Insights</span></h3>
                  <div className="text-[10px] font-black uppercase tracking-widest opacity-20">Based on Category</div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {posts
                    .filter(p => p.id !== selectedPost.id && (p.category === selectedPost.category || posts.indexOf(p) < 3))
                    .slice(0, 3)
                    .map((relatedPost, idx) => (
                      <motion.div
                        key={relatedPost.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        onClick={() => { setSelectedPost(relatedPost); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className="group cursor-pointer space-y-4"
                      >
                        <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-zinc-100 transition-all group-hover:shadow-2xl group-hover:shadow-black/10">
                          <img 
                            src={relatedPost.imageUrl} 
                            className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105" 
                            alt={relatedPost.title} 
                          />
                        </div>
                        <div className="space-y-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-black/30">{relatedPost.category}</span>
                          <h4 className="text-xl font-black uppercase tracking-tighter leading-tight group-hover:underline underline-offset-4">{relatedPost.title}</h4>
                        </div>
                      </motion.div>
                    ))}
                </div>
              </div>

              <div className="pt-24 pb-12 border-t border-black/5 text-center">
                 <button 
                   onClick={() => { setView('tools'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                   className="px-12 py-6 bg-black text-white rounded-full font-black uppercase tracking-[0.2em] text-xs hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-black/20"
                 >
                   Access Privacy Toolbox
                 </button>
              </div>
            </motion.div>
          )
        ) : (
            <motion.div 
               key="tools-view"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="space-y-12"
            >
               <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 py-8 border-b-2 border-black/5">
                 <div>
                   <div className="inline-block px-3 py-1 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-sm mb-4">
                     Identity Shields
                   </div>
                   <h2 className="text-5xl font-black uppercase tracking-tighter">Privacy Toolbox</h2>
                   <p className="text-[#666] mt-2 font-medium">Boutique tools for digital self-defense.</p>
                 </div>
                 {isAdmin && (
                   <button 
                     onClick={handleSeedAction}
                     className="px-6 py-3 border-2 border-black/10 rounded-full text-xs font-black uppercase tracking-widest hover:bg-black hover:text-white transition-all flex items-center gap-2"
                   >
                     <Plus size={16} /> Seed Admin Data
                   </button>
                 )}
               </div>

               {/* Reuse verification logic */}
               {!selectedNumber ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {loading ? (
                       Array(6).fill(0).map((_, i) => <div key={i} className="h-64 bg-zinc-50 rounded-3xl animate-pulse" />)
                    ) : numbers.map(num => (
                      <motion.div
                        key={num.id}
                        whileHover={{ y: -8 }}
                        onClick={() => setSelectedNumber(num)}
                        className="group bg-white p-10 rounded-[2.5rem] border border-black/[0.03] shadow-xl shadow-black/[0.02] cursor-pointer relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 p-8">
                           <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        </div>
                        <div className="space-y-8">
                          <img src={getFlagUrl(num.countryCode)} className="w-12 h-12 grayscale group-hover:grayscale-0 transition-all duration-500" alt={num.country} />
                          <div>
                            <h3 className="text-3xl font-black uppercase tracking-tighter leading-none mb-1">{num.phoneNumber}</h3>
                            <p className="text-xs font-black uppercase tracking-widest text-black/30 underline decoration-1 underline-offset-4">{num.country}</p>
                          </div>
                          <div className="flex items-center gap-2 pt-4 opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
                             <div className="flex-1 h-[2px] bg-black/5" />
                             <span className="text-[10px] font-black uppercase tracking-widest">Connect Now</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                 </div>
               ) : (
                <div className="grid grid-cols-1 xl:grid-cols-4 gap-12">
                   <div className="xl:col-span-1 space-y-8">
                      <button 
                        onClick={() => setSelectedNumber(null)}
                        className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-black/50 hover:text-black transition-colors"
                      >
                        <ChevronRight size={18} className="rotate-180" /> Back to Tools
                      </button>
                      
                      <div className="bg-white rounded-[2rem] p-8 border border-black/5 shadow-2xl shadow-black/5">
                        <img src={getFlagUrl(selectedNumber.countryCode)} className="w-16 h-16 rounded-3xl mb-6 shadow-lg shadow-black/10" alt="Flag" />
                        <h3 className="text-2xl font-black uppercase tracking-tight">{selectedNumber.phoneNumber}</h3>
                        <p className="text-sm font-medium text-black/40 mb-8 lowercase tracking-widest">{selectedNumber.country}</p>
                        
                        <div className="space-y-4">
                           {user ? (
                             <button
                               onClick={simulateIncomingSMS}
                               disabled={isSimulating}
                               className="w-full py-4 bg-black text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-800 disabled:opacity-50 transition-all shadow-xl shadow-black/10 flex items-center justify-center gap-2"
                             >
                               {isSimulating ? <RefreshCw className="animate-spin" size={18} /> : <Send size={16} />}
                               Test Signal
                             </button>
                           ) : (
                             <button onClick={signIn} className="w-full py-4 border-2 border-dashed border-black/10 text-black/30 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:border-black/30 transition-all">
                               Auth Required for Simulation
                             </button>
                           )}
                        </div>
                      </div>
                   </div>

                   <div className="xl:col-span-3 space-y-6">
                      <div className="flex items-center justify-between pb-4 border-b border-black/5">
                         <h3 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
                           Live Signals <div className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                         </h3>
                         <span className="text-[10px] font-black px-3 py-1 bg-black text-white rounded-full">{messages.length} ACTIVE</span>
                      </div>

                      <div className="grid grid-cols-1 gap-6">
                        {messages.length > 0 ? messages.map((msg, idx) => (
                           <motion.div 
                             key={msg.id}
                             initial={{ opacity: 0, x: 20 }}
                             animate={{ opacity: 1, x: 0 }}
                             className="bg-white p-8 rounded-[2rem] border border-black/5 shadow-sm group hover:shadow-xl transition-all duration-500"
                           >
                             <div className="flex justify-between items-start mb-4">
                               <div className="flex items-center gap-3">
                                 <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center font-black italic text-zinc-400">#</div>
                                 <span className="text-sm font-black tracking-widest text-black/30 uppercase">{msg.from.substring(0, 10)}</span>
                               </div>
                               <span className="text-[10px] font-bold opacity-30 italic">{msg.receivedAt?.toDate().toLocaleTimeString()}</span>
                             </div>
                             <p className="text-lg font-bold tracking-tight text-zinc-800 border-l-4 border-zinc-100 pl-6 py-2">
                                {msg.text}
                             </p>
                             <div className="mt-6 pt-4 border-t border-black/5 flex items-center justify-end text-[10px] font-black uppercase tracking-widest text-green-500 gap-2">
                               <CheckCircle2 size={12} /> SECURE SIGNAL RECEIVED
                             </div>
                           </motion.div>
                        )) : (
                          <div className="h-[400px] flex flex-col items-center justify-center bg-zinc-50 rounded-[3rem] border-2 border-dashed border-black/5 text-center px-12">
                             <div className="w-20 h-20 bg-white rounded-3xl shadow-lg flex items-center justify-center mb-6">
                               <Clock className="text-black/10 animate-pulse" size={40} />
                             </div>
                             <h4 className="text-xl font-black uppercase">Awaiting Transmission...</h4>
                             <p className="text-sm text-black/30 font-medium max-w-xs mt-2">Send an SMS code to the encrypted line above. It will appear here instantly.</p>
                          </div>
                        )}
                      </div>
                   </div>
                </div>
               )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-40 bg-white border-t border-black/5 pt-32 pb-20 overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-[0.02]">
           <span className="text-[25rem] font-black uppercase italic tracking-tighter leading-none">Clossy</span>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-4 gap-20 relative z-10">
          <div className="lg:col-span-2 space-y-12">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center shadow-xl shadow-black/10">
                <span className="text-lg font-black italic">C</span>
              </div>
              <span className="text-3xl font-black tracking-tighter uppercase">Clossy <span className="font-light opacity-50 underline decoration-1 underline-offset-4 text-xl">Blog</span></span>
            </div>
            <p className="text-xl font-medium text-[#666] max-w-sm leading-relaxed">
              Curating the intersection of high-end digital aesthetics and radical individual privacy.
            </p>
            <div className="flex gap-6 pt-4">
               {['Twitter', 'GitHub', 'Discord'].map(link => (
                 <a key={link} href="#" className="text-xs font-black uppercase tracking-widest text-black/30 hover:text-black transition-all underline decoration-1 underline-offset-4">{link}</a>
               ))}
            </div>
          </div>
          
          <div className="space-y-8">
            <h4 className="text-xs font-black uppercase tracking-widest opacity-30">Archives</h4>
            <ul className="space-y-4 text-sm font-bold uppercase tracking-tighter">
              <li><a href="#" className="hover:px-2 hover:bg-black hover:text-white transition-all inline-block">The Privacy Vault</a></li>
              <li><a href="#" className="hover:px-2 hover:bg-black hover:text-white transition-all inline-block">Security Patterns</a></li>
              <li><a href="#" className="hover:px-2 hover:bg-black hover:text-white transition-all inline-block">Boutique Tech</a></li>
            </ul>
          </div>

          <div className="space-y-8">
            <h4 className="text-xs font-black uppercase tracking-widest opacity-30">Inquiries</h4>
            <ul className="space-y-4 text-sm font-bold uppercase tracking-tighter">
              <li><a href="#" className="hover:px-2 hover:bg-black hover:text-white transition-all inline-block">Partnerships</a></li>
              <li><a href="#" className="hover:px-2 hover:bg-black hover:text-white transition-all inline-block">Submissions</a></li>
              <li><a href="#" className="hover:px-2 hover:bg-black hover:text-white transition-all inline-block">Terms of Access</a></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 mt-32 pt-12 border-t border-black/5 flex flex-col md:flex-row justify-between items-center gap-8">
          <p className="text-[10px] font-black uppercase tracking-widest opacity-20 italic">© 2026 CLOSSY DIGITAL EST. LONDON</p>
          <div className="flex items-center gap-10">
             <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                <span className="text-[10px] font-black uppercase tracking-widest opacity-40">System Core 1.4.0</span>
             </div>
             <div className="flex items-center gap-2">
                <Shield size={12} className="opacity-20" />
                <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Encrypted AES-256</span>
             </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

