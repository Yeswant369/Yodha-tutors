import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, addDoc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Star, Clock, CheckCircle, XCircle, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export default function StudentDashboard() {
  const { profile, user } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'applications'), where('studentId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setApplications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  const handleRateTutor = async (tutorId: string, rating: number, comment: string) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'ratings'), {
        tutorId,
        studentId: user.uid,
        rating,
        comment,
        createdAt: new Date().toISOString()
      });
      toast.success("Rating submitted!");
    } catch (error) {
      toast.error("Failed to submit rating");
    }
  };

  if (profile?.role !== 'student' && profile?.role !== 'admin') {
    return <div className="p-20 text-center">Access Denied. You must be a student.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight">My Applications</h1>
        <p className="text-zinc-400">Track your tuition requests and their status</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(i => <div key={i} className="h-32 bg-zinc-900 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {applications.length === 0 ? (
            <Card className="bg-zinc-900 border-zinc-800 text-center py-20">
              <CardContent>
                <p className="text-zinc-500">You haven't applied for any tuitions yet.</p>
                <Button variant="link" className="text-orange-500 mt-2" onClick={() => window.location.href = '/'}>
                  Browse Tuitions
                </Button>
              </CardContent>
            </Card>
          ) : (
            applications.map((app) => (
              <Card key={app.id} className="bg-zinc-900 border-zinc-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="text-xl">Application #{app.id.slice(0, 6)}</CardTitle>
                    <CardDescription className="flex items-center mt-1">
                      <Clock className="w-4 h-4 mr-1" />
                      Applied on {new Date(app.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <Badge 
                    variant={app.status === 'pending' ? 'outline' : app.status === 'accepted' ? 'default' : 'destructive'}
                    className="px-4 py-1 text-sm uppercase"
                  >
                    {app.status}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 mb-4">
                    <p className="text-sm text-zinc-400 mb-1 uppercase tracking-wider font-bold">Your Message</p>
                    <p className="text-zinc-200 italic">"{app.message}"</p>
                  </div>
                  
                  {app.status === 'accepted' && (
                    <div className="flex justify-end">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="border-orange-500/50 text-orange-500 hover:bg-orange-500/10">
                            <Star className="w-4 h-4 mr-2" />
                            Rate Tutor
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-zinc-950 border-zinc-800 text-zinc-100">
                          <DialogHeader>
                            <DialogTitle>Rate your experience</DialogTitle>
                          </DialogHeader>
                          <form onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.currentTarget);
                            handleRateTutor(app.adId, Number(formData.get('rating')), formData.get('comment') as string);
                          }} className="space-y-4 mt-4">
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Rating (1-5)</label>
                              <Input name="rating" type="number" min="1" max="5" required className="bg-zinc-900 border-zinc-800" />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Comment</label>
                              <textarea 
                                name="comment"
                                required
                                placeholder="How was the tutor?"
                                className="w-full h-24 bg-zinc-900 border-zinc-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                              />
                            </div>
                            <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700">
                              Submit Rating
                            </Button>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
