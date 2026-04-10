import { useState, useEffect, useRef } from 'react';
import { useTuitions, TuitionAd } from '../hooks/useTuitions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Search, MapPin, BookOpen, GraduationCap, Clock, ChevronDown, Send, Star, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '../hooks/useAuth';
import { db } from '../firebase';
import { collection, addDoc, onSnapshot, query } from 'firebase/firestore';
import { toast } from 'sonner';
import { sendTelegramNotification } from '../lib/notifications';

const MOBILE_SERVICES = [
  {
    title: 'M.Com Computer Applications',
    subjects: ['Cost & Account Management', 'Financial Accounting', 'Business Accounting Software', 'Internet & Web Designing', 'Banking Law & Theory'],
  },
  {
    title: 'M.Com Statistics',
    subjects: ['Advanced Statistics (I-XII)', 'Testing of Hypothesis', 'Mathematical Economics', 'Econometrics Methods', 'National Income'],
  },
  {
    title: 'M.Com Economic Analysis',
    subjects: ['Organizational Behaviour', 'Managerial Economics', 'Corporate Finance', 'Strategic Management', 'Human Resource Management'],
  },
  {
    title: 'High School Mathematics',
    subjects: ['10th Grade CBSE', 'Board Exam Preparation', 'Problem-solving Techniques', 'Conceptual Clarity'],
  },
  {
    title: 'Physics & Chemistry',
    subjects: ['12th Grade State Board', 'Practicals & Theory', 'JEE / NEET Basics', 'Numericals'],
  },
  {
    title: 'Spoken English',
    subjects: ['Vocabulary Building', 'Public Speaking', 'Pronunciation Training', 'Interactive Sessions'],
  },
  {
    title: 'Python Programming',
    subjects: ['Data Structures', 'Algorithms', 'Web Scraping', 'Basic Machine Learning'],
  },
];

function MobileServiceAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="mobile-services-section">
      <div className="mobile-services-header">
        <h2>Our Services</h2>
        <p>Tap a subject to explore</p>
      </div>
      <div className="mobile-services-list">
        {MOBILE_SERVICES.map((service, i) => {
          const isOpen = openIndex === i;
          return (
            <div key={i} className="mobile-service-item">
              <button
                className={`mobile-service-trigger ${isOpen ? 'open' : ''}`}
                onClick={() => setOpenIndex(isOpen ? null : i)}
                aria-expanded={isOpen}
              >
                <span>{service.title}</span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                  className="mobile-service-chevron"
                >
                  <ChevronDown size={16} />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{
                      height: 'auto',
                      opacity: 1,
                      transition: {
                        height: { duration: 0.45, ease: [0.4, 0, 0.2, 1] },
                        opacity: { duration: 0.25, delay: 0.1 },
                      },
                    }}
                    exit={{
                      height: 0,
                      opacity: 0,
                      transition: {
                        height: { duration: 0.35, ease: [0.4, 0, 0.2, 1] },
                        opacity: { duration: 0.15 },
                      },
                    }}
                    className="mobile-service-content"
                    style={{ overflow: 'hidden' }}
                  >
                    <ul>
                      {service.subjects.map((s, j) => (
                        <li key={j}>{s}</li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function LandingPage() {
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const { tuitions, loading } = useTuitions();
  const { profile, user } = useAuth();
  const [blogs, setBlogs] = useState<any[]>([]);
  const listingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubBlogs = onSnapshot(query(collection(db, 'blogs')), (snapshot) => {
      setBlogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubBlogs();
  }, []);

  const searchTerm = activeSearch.toLowerCase();
  const filteredTuitions = tuitions.filter(t => {
    if (!searchTerm) return true;
    return (
      t.subject?.toLowerCase().includes(searchTerm) ||
      t.description?.toLowerCase().includes(searchTerm) ||
      t.board?.toLowerCase().includes(searchTerm) ||
      t.grade?.toLowerCase().includes(searchTerm) ||
      t.location?.toLowerCase().includes(searchTerm)
    );
  });

  const handleSearch = () => {
    setActiveSearch(searchInput);
    if (searchInput.trim()) {
      setTimeout(() => {
        listingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleApply = async (ad: TuitionAd, message: string, phone: string) => {
    if (!user) {
      toast.error('Please login to send an enquiry');
      return;
    }
    try {
      await addDoc(collection(db, 'applications'), {
        adId: ad.id,
        studentId: user.uid,
        studentName: profile?.displayName || user.displayName || 'Anonymous',
        studentEmail: user.email,
        phone,
        message,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      toast.success('Enquiry submitted successfully!');
      const notificationMsg = `
<b>New Tuition Enquiry!</b>
<b>Student:</b> ${profile?.displayName || user.displayName}
<b>Phone:</b> ${phone}
<b>Subject:</b> ${ad.subject}
<b>Location:</b> ${ad.location}
<b>Message:</b> ${message}
      `;
      await sendTelegramNotification(notificationMsg);
    } catch (error) {
      console.error('Application error:', error);
      toast.error('Failed to submit enquiry');
    }
  };

  const handleBlogEnquiry = async (blog: any, message: string, phone: string) => {
    if (!user) {
      toast.error('Please login to send an enquiry');
      return;
    }
    try {
      await addDoc(collection(db, 'applications'), {
        type: 'blog_enquiry',
        blogId: blog.id,
        blogTitle: blog.title,
        studentId: user.uid,
        studentName: profile?.displayName || user.displayName || 'Anonymous',
        studentEmail: user.email,
        phone,
        message,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      toast.success('Enquiry submitted successfully!');
      const notificationMsg = `
<b>New Blog Enquiry!</b>
<b>Student:</b> ${profile?.displayName || user.displayName}
<b>Phone:</b> ${phone}
<b>Blog:</b> ${blog.title}
<b>Message:</b> ${message}
      `;
      await sendTelegramNotification(notificationMsg);
    } catch (error) {
      console.error('Application error:', error);
      toast.error('Failed to submit enquiry');
    }
  };

  return (
    <div className="pb-20">
      {/* Hero */}
      <section className="relative py-20 overflow-hidden border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-bold tracking-tighter mb-6"
          >
            HOME TUITIONS IN <span className="text-orange-500">VIJAYAWADA</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-zinc-400 max-w-2xl mx-auto mb-10"
          >
            Verified, qualified tutors for all boards and syllabi. Personalized lesson plans and flexible timings at your doorstep.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col md:flex-row gap-3 max-w-2xl mx-auto bg-zinc-900 p-3 rounded-2xl border border-zinc-800 shadow-2xl"
          >
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
              <Input
                placeholder="Search by Subject, Grade, Board, or Location..."
                className="pl-10 bg-zinc-950 border-zinc-800 h-12 w-full"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            </div>
            <Button
              className="bg-orange-600 hover:bg-orange-700 text-white h-12 px-6 rounded-xl font-semibold transition-all active:scale-95"
              onClick={handleSearch}
            >
              Search
            </Button>
          </motion.div>
          {activeSearch && (
            <div className="mt-3 text-sm text-zinc-500">
              Showing results for <span className="text-orange-400 font-medium">"{activeSearch}"</span>
              <button
                className="ml-2 text-zinc-600 hover:text-zinc-400 underline underline-offset-2 transition-colors"
                onClick={() => { setActiveSearch(''); setSearchInput(''); }}
              >
                Clear
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Mobile Services Accordion — visible only on mobile */}
      <div className="md:hidden">
        <MobileServiceAccordion />
      </div>

      {/* Featured Programs — visible only on desktop */}
      <section className="hidden md:block bg-zinc-900/50 py-16 border-y border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-white">Specialized M.Com Programs</h2>
            <p className="text-zinc-400 mt-2">Expert guidance for advanced commerce and analysis subjects</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: 'Computer Applications',
                subjects: ['Cost & Account Management', 'Financial Accounting', 'Business Accounting Software', 'Internet & Web Designing', 'Banking Law & Theory'],
              },
              {
                title: 'Statistics',
                subjects: ['Advanced Statistics (I-XII)', 'Testing of Hypothesis', 'Mathematical Economics', 'Econometrics Methods', 'National Income'],
              },
              {
                title: 'Economic Analysis',
                subjects: ['Organizational Behaviour', 'Managerial Economics', 'Corporate Finance', 'Strategic Management', 'Human Resource Management'],
              },
            ].map((program, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900 active:scale-95 transition-transform cursor-pointer"
                onClick={() => { setSearchInput(program.title); setActiveSearch(program.title); }}
              >
                <h3 className="text-xl font-bold text-white mb-4 flex items-center">
                  <BookOpen className="w-5 h-5 mr-2 text-orange-500" />
                  {program.title}
                </h3>
                <ul className="space-y-2">
                  {program.subjects.map((s, j) => (
                    <li key={j} className="text-sm text-zinc-400 flex items-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-orange-500/50 mr-2" />
                      {s}
                    </li>
                  ))}
                </ul>
                <button
                  className="mt-6 text-sm text-orange-500 hover:text-orange-400 transition-colors font-medium"
                >
                  View All Subjects
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tuition Listings */}
      <section ref={listingRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Available Tuitions</h2>
            <p className="text-zinc-400">Find the perfect tutor for your needs</p>
          </div>
          <div className="text-sm text-zinc-500">
            {filteredTuitions.length} result{filteredTuitions.length !== 1 ? 's' : ''}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-zinc-900 rounded-2xl animate-pulse border border-zinc-800" />
            ))}
          </div>
        ) : filteredTuitions.length === 0 ? (
          <div className="text-center py-20 text-zinc-500">
            <p className="text-lg font-medium">No tuitions found</p>
            {activeSearch && (
              <p className="text-sm mt-2">
                Try a different search or{' '}
                <button
                  className="text-orange-500 hover:text-orange-400 underline underline-offset-2"
                  onClick={() => { setActiveSearch(''); setSearchInput(''); }}
                >
                  clear filters
                </button>
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTuitions.map((ad) => (
              <motion.div
                key={ad.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors group overflow-hidden active:scale-[0.98]">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="bg-zinc-800 text-zinc-300 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">
                        {ad.board}
                      </div>
                      <div className="text-zinc-400 flex items-center text-sm">
                        <Star className="w-4 h-4 text-yellow-500 mr-1 fill-yellow-500" />
                        4.8
                      </div>
                    </div>
                    <CardTitle className="text-xl mt-2 group-hover:text-white transition-colors">{ad.subject}</CardTitle>
                    <CardDescription className="flex items-center text-zinc-400">
                      <GraduationCap className="w-4 h-4 mr-1" />
                      Grade {ad.grade}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center text-sm text-zinc-300">
                      <MapPin className="w-4 h-4 mr-2 text-zinc-500" />
                      {ad.location}
                    </div>
                    <div className="flex items-center text-sm text-zinc-300">
                      <Clock className="w-4 h-4 mr-2 text-zinc-500" />
                      Flexible Timings
                    </div>
                    <p className="text-sm text-zinc-400 line-clamp-2">
                      {ad.description}
                    </p>
                  </CardContent>
                  <CardFooter className="flex justify-between items-center border-t border-zinc-800 pt-4">
                    <span className="text-orange-500 font-bold text-base">₹{ad.fees}<span className="text-zinc-500 text-xs font-normal">/mo</span></span>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button className="bg-zinc-100 text-zinc-950 hover:bg-white active:scale-95 transition-transform">
                          Send Enquiry
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-zinc-950 border-zinc-800 text-zinc-100">
                        <DialogHeader>
                          <DialogTitle>Enquiry for {ad.subject}</DialogTitle>
                        </DialogHeader>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.currentTarget);
                            handleApply(ad, formData.get('message') as string, formData.get('phone') as string);
                            (e.currentTarget as HTMLFormElement).reset();
                          }}
                          className="space-y-4 mt-4"
                        >
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Phone Number</label>
                            <Input name="phone" type="tel" required placeholder="Your contact number" className="bg-zinc-900 border-zinc-800" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Message</label>
                            <textarea
                              name="message"
                              required
                              placeholder="Tell us about your requirements..."
                              className="w-full h-32 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                            />
                          </div>
                          <Button type="submit" className="w-full bg-white text-black hover:bg-zinc-200 active:scale-95 transition-transform">
                            Submit Enquiry
                          </Button>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Tutor Blogs Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-zinc-800">
        <div className="mb-10">
          <h2 className="text-3xl font-bold tracking-tight">Tutor Updates</h2>
          <p className="text-zinc-400">Latest news and announcements from our tutors</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {blogs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(blog => (
            <Card key={blog.id} className="bg-zinc-900 border-zinc-800 active:scale-[0.98] transition-transform">
              <CardHeader>
                {blog.image && (
                  <div className="w-full h-48 mb-4 overflow-hidden rounded-lg">
                    <img src={blog.image} alt={blog.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                )}
                <div className="flex items-center space-x-2 mb-2">
                  <FileText className="w-4 h-4 text-zinc-400" />
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Update</span>
                </div>
                <CardTitle className="text-xl text-white">{blog.title}</CardTitle>
                <CardDescription>Posted by {blog.authorName} &middot; {new Date(blog.createdAt).toLocaleDateString()}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-zinc-300 whitespace-pre-wrap text-sm">{blog.content}</p>
              </CardContent>
              <CardFooter className="flex justify-end items-center border-t border-zinc-800 pt-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-zinc-100 text-zinc-950 hover:bg-white active:scale-95 transition-transform">
                      Send Enquiry
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-zinc-950 border-zinc-800 text-zinc-100">
                    <DialogHeader>
                      <DialogTitle>Enquiry for {blog.title}</DialogTitle>
                    </DialogHeader>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        handleBlogEnquiry(blog, formData.get('message') as string, formData.get('phone') as string);
                        (e.currentTarget as HTMLFormElement).reset();
                      }}
                      className="space-y-4 mt-4"
                    >
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Phone Number</label>
                        <Input name="phone" type="tel" required placeholder="Your contact number" className="bg-zinc-900 border-zinc-800" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Message</label>
                        <textarea
                          name="message"
                          required
                          placeholder="Tell us about your requirements..."
                          className="w-full h-32 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-white outline-none transition-all"
                        />
                      </div>
                      <Button type="submit" className="w-full bg-white text-black hover:bg-zinc-200 active:scale-95 transition-transform">
                        Submit Enquiry
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardFooter>
            </Card>
          ))}
          {blogs.length === 0 && (
            <div className="col-span-full text-center py-10 text-zinc-500">
              No blog posts available yet.
            </div>
          )}
        </div>
      </section>

      <style>{`
        /* Mobile services accordion */
        .mobile-services-section {
          padding: 32px 16px 24px;
          border-bottom: 1px solid #27272a;
          background: #09090b;
        }

        .mobile-services-header {
          margin-bottom: 20px;
        }

        .mobile-services-header h2 {
          font-size: 22px;
          font-weight: 700;
          color: #fafafa;
          letter-spacing: -0.02em;
          margin-bottom: 4px;
        }

        .mobile-services-header p {
          font-size: 13px;
          color: #71717a;
        }

        .mobile-services-list {
          display: flex;
          flex-direction: column;
          border: 1px solid #27272a;
          border-radius: 12px;
          overflow: hidden;
        }

        .mobile-service-item {
          border-bottom: 1px solid #27272a;
        }

        .mobile-service-item:last-child {
          border-bottom: none;
        }

        .mobile-service-trigger {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 18px;
          background: #18181b;
          border: none;
          color: #e4e4e7;
          font-size: 14px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          text-align: left;
          transition: background 0.15s, color 0.15s;
          letter-spacing: -0.01em;
        }

        .mobile-service-trigger.open {
          color: #fafafa;
          background: #1f1f22;
        }

        .mobile-service-trigger:active {
          background: #27272a;
        }

        .mobile-service-chevron {
          color: #71717a;
          flex-shrink: 0;
          display: flex;
          align-items: center;
        }

        .mobile-service-content {
          background: #09090b;
        }

        .mobile-service-content ul {
          padding: 12px 18px 16px 18px;
          list-style: none;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .mobile-service-content li {
          font-size: 13px;
          color: #a1a1aa;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .mobile-service-content li::before {
          content: '';
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: #f97316;
          flex-shrink: 0;
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
}
