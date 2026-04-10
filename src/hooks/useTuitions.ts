import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, orderBy, where } from 'firebase/firestore';

export interface TuitionAd {
  id: string;
  ownerId: string;
  subject: string;
  grade: string;
  board: string;
  location: string;
  fees: number;
  description: string;
  status: 'active' | 'closed';
  createdAt: string;
}

export function useTuitions(filters?: { subject?: string; location?: string }) {
  const [tuitions, setTuitions] = useState<TuitionAd[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q = query(collection(db, 'tuitions'), orderBy('createdAt', 'desc'));

    if (filters?.subject) {
      q = query(q, where('subject', '==', filters.subject));
    }
    if (filters?.location) {
      q = query(q, where('location', '==', filters.location));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TuitionAd));
      setTuitions(data);
      setLoading(false);
    }, (error) => {
      console.error("Firestore error:", error);
      setLoading(false);
    });

    return unsubscribe;
  }, [filters?.subject, filters?.location]);

  return { tuitions, loading };
}
