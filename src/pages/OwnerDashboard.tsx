import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PlusCircle, Users, BookOpen, CheckCircle, XCircle, Clock, CalendarCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function OwnerDashboard() {
  const { profile, user } = useAuth();
  const [ads, setAds] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    const adsQuery = query(collection(db, 'tuitions'), where('ownerId', '==', user.uid));
    const unsubscribeAds = onSnapshot(adsQuery, (snapshot) => {
      setAds(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Applications for all ads owned by this user
    const appsQuery = query(collection(db, 'applications'));
    const unsubscribeApps = onSnapshot(appsQuery, (snapshot) => {
      const allApps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Filter client-side because Firestore doesn't support easy "where adId in [myAds]" without complex queries or denormalization
      // For simplicity in this demo, we filter here. In production, we'd use a better structure.
      const myAdIds = ads.map(a => a.id);
      setApplications(allApps.filter((app: any) => myAdIds.includes(app.adId)));
      setLoading(false);
    });

    // Attendance records for this owner's tuitions
    const attendanceQuery = query(collection(db, 'attendance'), where('ownerId', '==', user.uid));
    const unsubscribeAttendance = onSnapshot(attendanceQuery, (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeAds();
      unsubscribeApps();
      unsubscribeAttendance();
    };
  }, [user, ads.length]);

  const handleAttendance = async (studentId: string, studentName: string, adId: string, status: 'present' | 'absent') => {
    try {
      await addDoc(collection(db, 'attendance'), {
        ownerId: user?.uid,
        studentId,
        studentName,
        adId,
        date: new Date().toISOString().split('T')[0],
        status,
        createdAt: new Date().toISOString()
      });
      toast.success(`Marked ${studentName} as ${status}`);
    } catch (error) {
      toast.error("Failed to record attendance");
    }
  };

  const handlePostAd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;

    const formData = new FormData(e.currentTarget);
    try {
      await addDoc(collection(db, 'tuitions'), {
        ownerId: user.uid,
        subject: formData.get('subject'),
        grade: formData.get('grade'),
        board: formData.get('board'),
        location: formData.get('location'),
        fees: Number(formData.get('fees')),
        description: formData.get('description'),
        status: 'active',
        createdAt: new Date().toISOString()
      });
      toast.success("Tuition ad posted successfully!");
      (e.target as HTMLFormElement).reset();
    } catch (error) {
      toast.error("Failed to post ad");
    }
  };

  const handleAppStatus = async (appId: string, status: 'accepted' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'applications', appId), { status });
      toast.success(`Application ${status}`);
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  if (profile?.role !== 'owner' && profile?.role !== 'admin') {
    return <div className="p-20 text-center">Access Denied. You must be an institute owner.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Institute Dashboard</h1>
          <p className="text-zinc-400">Manage your tuitions and student applications</p>
        </div>
      </div>

      <Tabs defaultValue="applications" className="space-y-6">
        <TabsList className="bg-zinc-900 border border-zinc-800 p-1">
          <TabsTrigger value="applications" className="data-[state=active]:bg-zinc-800">
            <Users className="w-4 h-4 mr-2" />
            Applications
          </TabsTrigger>
          <TabsTrigger value="ads" className="data-[state=active]:bg-zinc-800">
            <BookOpen className="w-4 h-4 mr-2" />
            My Ads
          </TabsTrigger>
          <TabsTrigger value="post" className="data-[state=active]:bg-zinc-800">
            <PlusCircle className="w-4 h-4 mr-2" />
            Post New Ad
          </TabsTrigger>
          <TabsTrigger value="attendance" className="data-[state=active]:bg-zinc-800">
            <CalendarCheck className="w-4 h-4 mr-2" />
            Attendance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="applications">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle>Recent Applications</CardTitle>
              <CardDescription>Review students interested in your tuitions</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-4">
                  {applications.length === 0 ? (
                    <div className="text-center py-20 text-zinc-500">No applications yet</div>
                  ) : (
                    applications.map((app) => (
                      <div key={app.id} className="p-4 bg-zinc-950 rounded-xl border border-zinc-800 flex justify-between items-center">
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-bold text-white">{app.studentName}</span>
                            <Badge variant={app.status === 'pending' ? 'outline' : app.status === 'accepted' ? 'default' : 'destructive'}>
                              {app.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-zinc-400 mb-2">Applied for: <span className="text-orange-500 font-medium">{ads.find(a => a.id === app.adId)?.subject}</span></p>
                          <p className="text-sm text-zinc-300 italic">"{app.message}"</p>
                        </div>
                        {app.status === 'pending' && (
                          <div className="flex space-x-2">
                            <Button size="sm" onClick={() => handleAppStatus(app.id, 'accepted')} className="bg-green-600 hover:bg-green-700">
                              <CheckCircle className="w-4 h-4 mr-1" /> Accept
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleAppStatus(app.id, 'rejected')}>
                              <XCircle className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ads">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ads.map((ad) => (
              <Card key={ad.id} className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <Badge variant="outline">{ad.board}</Badge>
                    <Badge className={ad.status === 'active' ? 'bg-green-600' : 'bg-red-600'}>{ad.status}</Badge>
                  </div>
                  <CardTitle className="mt-2">{ad.subject}</CardTitle>
                  <CardDescription>Grade {ad.grade} • {ad.location}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white mb-4">₹{ad.fees}</div>
                  <p className="text-sm text-zinc-400 line-clamp-3">{ad.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="post">
          <Card className="bg-zinc-900 border-zinc-800 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Create Tuition Advertisement</CardTitle>
              <CardDescription>Fill in the details to reach potential students</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePostAd} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Subject</label>
                    <Input name="subject" required placeholder="e.g. Physics" className="bg-zinc-950 border-zinc-800" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Grade/Class</label>
                    <Input name="grade" required placeholder="e.g. 10th" className="bg-zinc-950 border-zinc-800" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Board</label>
                    <Input name="board" required placeholder="e.g. CBSE" className="bg-zinc-950 border-zinc-800" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Monthly Fees (₹)</label>
                    <Input name="fees" type="number" required placeholder="e.g. 2000" className="bg-zinc-950 border-zinc-800" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Location</label>
                  <Input name="location" required placeholder="e.g. Patamata, Vijayawada" className="bg-zinc-950 border-zinc-800" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <textarea 
                    name="description"
                    required
                    placeholder="Describe the tuition details, timings, etc."
                    className="w-full h-32 bg-zinc-950 border-zinc-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                  />
                </div>
                <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700">
                  Post Advertisement
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle>Daily Attendance</CardTitle>
              <CardDescription>Record attendance for your active students</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {applications.filter(app => app.status === 'accepted').length === 0 ? (
                  <div className="text-center py-20 text-zinc-500">No active students yet</div>
                ) : (
                  applications.filter(app => app.status === 'accepted').map((app) => {
                    const today = new Date().toISOString().split('T')[0];
                    const todayRecord = attendance.find(r => r.studentId === app.studentId && r.adId === app.adId && r.date === today);
                    
                    return (
                      <div key={app.id} className="p-4 bg-zinc-950 rounded-xl border border-zinc-800 flex justify-between items-center">
                        <div>
                          <p className="font-bold text-white">{app.studentName}</p>
                          <p className="text-sm text-zinc-400">{ads.find(a => a.id === app.adId)?.subject}</p>
                        </div>
                        <div className="flex items-center space-x-4">
                          {todayRecord ? (
                            <Badge className={todayRecord.status === 'present' ? 'bg-green-600' : 'bg-red-600'}>
                              {todayRecord.status.toUpperCase()}
                            </Badge>
                          ) : (
                            <div className="flex space-x-2">
                              <Button size="sm" onClick={() => handleAttendance(app.studentId, app.studentName, app.adId, 'present')} className="bg-green-600 hover:bg-green-700">
                                Present
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => handleAttendance(app.studentId, app.studentName, app.adId, 'absent')}>
                                Absent
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
